export type ClassifyResult = {
  label: null;
  confidence: number;
  stub: boolean;
};

/**
 * AI classification is intentionally not implemented for this project.
 * The user always chooses the material themselves.
 */
export async function classify(imagePath: string): Promise<ClassifyResult> {
  void imagePath;
  return { label: null, confidence: 0, stub: true };
}
