import type { VoiceCoachScriptMarkupResult } from '../types/narration';

const DIACRITIC_OR_MIDDOT_RE = /[\u064B-\u065F\u0670\u00B7]/;
const DIACRITIC_OR_MIDDOT_GLOBAL_RE = /[\u064B-\u065F\u0670\u00B7]/g;
const INLINE_CUE_TOKEN_RE = /<(?:breath|laugh|gasp)>|\|(?:mhm|yeah)\|/gi;

/**
 * Normalizes a word down to its bare orthographic skeleton so annotated words
 * (with harakat or syllable middots) can be matched reliably against plain LLM outputs.
 */
export function stripWordAnnotations(word: string): string {
  return word
    .replace(DIACRITIC_OR_MIDDOT_GLOBAL_RE, '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(/\u200C/g, '')
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    .toLowerCase();
}

export function hasScriptAnnotations(text: string): boolean {
  return DIACRITIC_OR_MIDDOT_RE.test(text) || INLINE_CUE_TOKEN_RE.test(text);
}

/**
 * Splits a token into leading punctuation, core word, and trailing punctuation.
 */
function splitTokenPunctuation(token: string): {
  lead: string;
  core: string;
  tail: string;
} {
  const m = token.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
  if (!m) return { lead: '', core: token, tail: '' };
  return { lead: m[1] || '', core: m[2] || '', tail: m[3] || '' };
}

/**
 * Restores user-authored diacritics (harakat), syllable middots (`·`), inline performance cues
 * (`<breath>`, `<laugh>`, `<gasp>`, `|mhm|`, `|yeah|`), and paragraph breaks from `originalText`
 * onto `candidateText` whenever the LLM returned plain un-annotated words or collapsed paragraphs.
 */
export function preservePriorAnnotationsInCorrectedScript(
  originalText: string,
  candidateText: string
): string {
  const origTrimmed = originalText.trim();
  const candTrimmed = candidateText.trim();
  if (!origTrimmed) return candTrimmed;
  if (!candTrimmed) return origTrimmed;

  // Preserve paragraph structure if original has multiple paragraphs and candidate collapsed them
  const origParagraphs = origTrimmed
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  let workingCand = candTrimmed;

  // Step 1: Build word-by-word tokens from originalText, remembering cues and annotated cores
  const origRawTokens = origTrimmed.split(/\s+/).filter(Boolean);
  const origCoreTokens: Array<{
    raw: string;
    core: string;
    skeleton: string;
    hasMarks: boolean;
    precedingCues: string[];
    trailingCues: string[];
  }> = [];

  let pendingCues: string[] = [];
  for (const tok of origRawTokens) {
    if (/^(?:<(?:breath|laugh|gasp)>|\|(?:mhm|yeah)\|)$/i.test(tok)) {
      if (origCoreTokens.length > 0 && pendingCues.length === 0) {
        // Attach cue to trailing/following boundary; track on next word via pendingCues
      }
      pendingCues.push(tok);
      continue;
    }
    const { core } = splitTokenPunctuation(tok);
    const skeleton = stripWordAnnotations(tok);
    if (!skeleton) {
      if (pendingCues.length > 0 && origCoreTokens.length > 0) {
        origCoreTokens[origCoreTokens.length - 1].trailingCues.push(...pendingCues);
        pendingCues = [];
      }
      continue;
    }
    origCoreTokens.push({
      raw: tok,
      core,
      skeleton,
      hasMarks: DIACRITIC_OR_MIDDOT_RE.test(core),
      precedingCues: pendingCues,
      trailingCues: [],
    });
    pendingCues = [];
  }
  if (pendingCues.length > 0 && origCoreTokens.length > 0) {
    origCoreTokens[origCoreTokens.length - 1].trailingCues.push(...pendingCues);
  }

  // Step 2: Walk candidate lines/paragraphs and align tokens with lookahead window
  const candLines = workingCand.split('\n');
  let origIdx = 0;

  const reconstructedLines = candLines.map((line) => {
    if (!line.trim()) return line;
    const candTokens = line.split(/\s+/).filter(Boolean);
    const outTokens: string[] = [];

    for (const cTok of candTokens) {
      // Keep any cues already present in candidate
      if (/^(?:<(?:breath|laugh|gasp)>|\|(?:mhm|yeah)\|)$/i.test(cTok)) {
        outTokens.push(cTok);
        continue;
      }

      const cSkel = stripWordAnnotations(cTok);
      if (!cSkel) {
        outTokens.push(cTok);
        continue;
      }

      // Search a bounded lookahead window in origCoreTokens for the matching skeleton
      let matchedPos = -1;
      const maxSearch = Math.min(origCoreTokens.length, origIdx + 10);
      for (let k = origIdx; k < maxSearch; k++) {
        if (origCoreTokens[k].skeleton === cSkel) {
          matchedPos = k;
          break;
        }
      }

      if (matchedPos >= 0) {
        const matched = origCoreTokens[matchedPos];
        // Restore preceding inline cues if candidate didn't already include them immediately before
        if (matched.precedingCues.length > 0) {
          for (const cue of matched.precedingCues) {
            const last = outTokens[outTokens.length - 1];
            if (!last || last.toLowerCase() !== cue.toLowerCase()) {
              outTokens.push(cue);
            }
          }
        }

        // Restore prior diacritics/middots if candidate stripped them while base word remained identical
        const candHasMarks = DIACRITIC_OR_MIDDOT_RE.test(cTok);
        if (!candHasMarks && matched.hasMarks) {
          const { lead, tail } = splitTokenPunctuation(cTok);
          outTokens.push(`${lead}${matched.core}${tail}`);
        } else {
          outTokens.push(cTok);
        }

        if (matched.trailingCues.length > 0) {
          for (const cue of matched.trailingCues) {
            outTokens.push(cue);
          }
        }

        origIdx = matchedPos + 1;
      } else {
        outTokens.push(cTok);
      }
    }

    return outTokens.join(' ');
  });

  workingCand = reconstructedLines.join('\n').replace(/[ \t]+/g, ' ').trim();

  // If original had multiple paragraphs and candidate became a single block, try splitting proportionally at sentence endings
  if (origParagraphs.length > 1 && !workingCand.includes('\n')) {
    const sentences = workingCand.split(/(?<=[.!؟?])\s+/);
    if (sentences.length >= origParagraphs.length) {
      const targetParas: string[] = [];
      let sIdx = 0;
      const totalOrigLen = origParagraphs.reduce((acc, p) => acc + p.length, 0) || 1;
      for (let p = 0; p < origParagraphs.length; p++) {
        if (p === origParagraphs.length - 1) {
          targetParas.push(sentences.slice(sIdx).join(' '));
          break;
        }
        const idealChars = Math.round((origParagraphs[p].length / totalOrigLen) * workingCand.length);
        let buf = '';
        while (sIdx < sentences.length - (origParagraphs.length - 1 - p)) {
          const next = buf ? `${buf} ${sentences[sIdx]}` : sentences[sIdx];
          if (buf && next.length > idealChars * 1.15) break;
          buf = next;
          sIdx++;
        }
        if (buf) targetParas.push(buf);
      }
      if (targetParas.length > 1) {
        workingCand = targetParas.join('\n\n');
      }
    }
  }

  return workingCand;
}

/**
 * Applies Voice Coach vocalization (`vocalizedWord`, `difficultTerms`, `syllableBreakdown`)
 * and optional `<breath>` cues without overwriting any annotations the user already added.
 */
export function buildEnrichedCoachScript(
  baseText: string,
  options: {
    originalUserText: string;
    markupResult: VoiceCoachScriptMarkupResult | null;
    preservePriorAnnotations: boolean;
    applyCoachVocalization: boolean;
    applyBreathCues: boolean;
  }
): string {
  let result = options.preservePriorAnnotations
    ? preservePriorAnnotationsInCorrectedScript(options.originalUserText, baseText)
    : baseText.trim();

  const markup = options.markupResult;
  if (!markup) return result;

  if (options.applyCoachVocalization) {
    // Build skeleton -> vocalized lookup from difficultTerms, syllableBreakdown, and segments
    const vocalizedLookup = new Map<string, string>();
    for (const term of markup.difficultTerms ?? []) {
      const skel = stripWordAnnotations(term.term);
      const voc = splitTokenPunctuation(String(term.vocalized || '').trim()).core;
      if (skel && voc && DIACRITIC_OR_MIDDOT_RE.test(voc) && stripWordAnnotations(voc) === skel) {
        vocalizedLookup.set(skel, voc);
      }
    }
    for (const syl of markup.syllableBreakdown ?? []) {
      const skel = stripWordAnnotations(syl.word);
      const voc = splitTokenPunctuation(String(syl.vocalized || '').trim()).core;
      if (skel && voc && DIACRITIC_OR_MIDDOT_RE.test(voc) && stripWordAnnotations(voc) === skel) {
        vocalizedLookup.set(skel, voc);
      }
    }
    for (const seg of markup.segments ?? []) {
      if (!seg.vocalizedWord) continue;
      const segWords = seg.text.split(/\s+/).filter(Boolean);
      const vocWords = seg.vocalizedWord.split(/\s+/).filter(Boolean);
      if (segWords.length === 1 && vocWords.length === 1) {
        const skel = stripWordAnnotations(segWords[0]);
        const vocCore = splitTokenPunctuation(vocWords[0]).core;
        if (skel && vocCore && DIACRITIC_OR_MIDDOT_RE.test(vocCore) && stripWordAnnotations(vocCore) === skel) {
          if (!vocalizedLookup.has(skel)) {
            vocalizedLookup.set(skel, vocCore);
          }
        }
      }
    }

    if (vocalizedLookup.size > 0) {
      result = result
        .split('\n')
        .map((line) =>
          line
            .split(/\s+/)
            .filter(Boolean)
            .map((tok) => {
              if (/^(?:<(?:breath|laugh|gasp)>|\|(?:mhm|yeah)\|)$/i.test(tok)) return tok;
              if (DIACRITIC_OR_MIDDOT_RE.test(tok)) return tok; // keep user's existing diacritics!
              const { lead, core, tail } = splitTokenPunctuation(tok);
              const skel = stripWordAnnotations(core);
              const replacement = vocalizedLookup.get(skel);
              return replacement ? `${lead}${replacement}${tail}` : tok;
            })
            .join(' ')
        )
        .join('\n');
    }
  }

  if (options.applyBreathCues && (markup.segments?.length ?? 0) > 0) {
    // Insert <breath> cues at segment boundaries marked breathBefore === 'deep'
    const breathAnchorSkeletons: string[] = [];
    for (const seg of markup.segments) {
      if (seg.breathBefore === 'deep') {
        const firstWord = seg.text.split(/\s+/).find((w) => stripWordAnnotations(w).length > 0);
        if (firstWord) {
          breathAnchorSkeletons.push(stripWordAnnotations(firstWord));
        }
      }
    }

    if (breathAnchorSkeletons.length > 0) {
      let anchorIdx = 0;
      result = result
        .split('\n')
        .map((line) => {
          const toks = line.split(/\s+/).filter(Boolean);
          const nextToks: string[] = [];
          for (let i = 0; i < toks.length; i++) {
            const tok = toks[i];
            const skel = stripWordAnnotations(tok);
            if (
              anchorIdx < breathAnchorSkeletons.length &&
              skel &&
              skel === breathAnchorSkeletons[anchorIdx]
            ) {
              const prev = nextToks[nextToks.length - 1] || '';
              if (i > 0 && !/<breath>/i.test(prev)) {
                nextToks.push('<breath>');
              }
              anchorIdx++;
            }
            nextToks.push(tok);
          }
          return nextToks.join(' ');
        })
        .join('\n');
    }
  }

  return result.trim();
}
