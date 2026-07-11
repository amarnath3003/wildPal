// Gemma 4 model catalog. URLs verified against the HuggingFace API on
// 2026-07-10 (public, no auth gate); byte sizes are the exact LFS sizes from
// the repo tree, used to validate downloads. Carried over from the proven
// gemma4-test app; vision (mmproj) entries added for the analyze_photo tool.

export interface ModelFileSpec {
  url: string;
  filename: string;
  bytes: number;
  kind: 'model' | 'mmproj';
}

export interface CatalogModel {
  id: string;
  name: string;
  quant: string;
  vision: boolean;
  /** Minimum device RAM (GB) for auto-select. */
  minRamGb: number;
  description: string;
  /** Context window to allocate on load. Kept small — RAM is the scarce resource. */
  nCtx: number;
  files: ModelFileSpec[];
}

// Ordered worst-hardware-first; modelSelect picks the last entry whose
// minRamGb fits the device.
export const MODEL_CATALOG: CatalogModel[] = [
  {
    id: 'gemma-4-e2b-qat-q2',
    name: 'Gemma 4 E2B QAT',
    quant: 'UD-Q2_K_XL',
    vision: false,
    minRamGb: 0,
    description:
      '2.2 GB. Quantization-aware-trained mobile build — the fastest Gemma 4 for older/6 GB phones. Proven at 4.7 tok/s on a OnePlus 5T.',
    nCtx: 2048,
    files: [
      {
        url: 'https://huggingface.co/unsloth/gemma-4-E2B-it-qat-mobile-GGUF/resolve/main/gemma-4-E2B-it-qat-UD-Q2_K_XL.gguf',
        filename: 'gemma-4-E2B-it-qat-UD-Q2_K_XL.gguf',
        bytes: 2_186_184_768,
        kind: 'model',
      },
    ],
  },
  {
    id: 'gemma-4-e2b-q4',
    name: 'Gemma 4 E2B',
    quant: 'Q4_K_M',
    vision: false,
    minRamGb: 7.2,
    description:
      '2.9 GB. Best quality that fits an 8 GB phone — better JSON discipline for the agent loop. The demo-phone build.',
    nCtx: 2048,
    files: [
      {
        url: 'https://huggingface.co/unsloth/gemma-4-E2B-it-GGUF/resolve/main/gemma-4-E2B-it-Q4_K_M.gguf',
        filename: 'gemma-4-E2B-it-Q4_K_M.gguf',
        bytes: 3_106_736_256,
        kind: 'model',
      },
    ],
  },
  {
    id: 'gemma-4-e4b-q4',
    name: 'Gemma 4 E4B',
    quant: 'Q4_K_M',
    vision: false,
    minRamGb: 11,
    description: '4.6 GB. The bigger brain — only for 12 GB+ devices.',
    nCtx: 2048,
    files: [
      {
        url: 'https://huggingface.co/unsloth/gemma-4-E4B-it-GGUF/resolve/main/gemma-4-E4B-it-Q4_K_M.gguf',
        filename: 'gemma-4-E4B-it-Q4_K_M.gguf',
        bytes: 4_977_169_568,
        kind: 'model',
      },
    ],
  },
];

/**
 * Optional vision projector for E2B (stretch goal — analyze_photo tool).
 * Downloaded separately so the base agent never pays its 986 MB.
 */
export const E2B_MMPROJ: ModelFileSpec = {
  url: 'https://huggingface.co/unsloth/gemma-4-E2B-it-GGUF/resolve/main/mmproj-F16.gguf',
  filename: 'gemma-4-E2B-mmproj-F16.gguf',
  bytes: 985_654_080, // exact LFS size, verified via HF API 2026-07-11
  kind: 'mmproj',
};

export function totalBytes(model: CatalogModel): number {
  return model.files.reduce((sum, f) => sum + f.bytes, 0);
}

export function getModel(id: string): CatalogModel {
  const model = MODEL_CATALOG.find(m => m.id === id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}
