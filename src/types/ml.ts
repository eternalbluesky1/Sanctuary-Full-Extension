/**
 * ML Types
 * Types for predictions, clustering, and model state
 */

// ============================================
// Prediction Types
// ============================================

export interface PredictionResult {
    tiredness: number;          // Predicted value (1-7)
    tirednessLabel: string;     // Human label
    tirednessSticker: string;   // Emoji sticker
    tension: number;            // Predicted value (1-7)
    tensionLabel: string;       // Human label
    tensionSticker: string;     // Emoji sticker
    confidence: number;         // 0-1 confidence score
    prescription?: string;      // AI-generated suggestion (optional)
}

// ============================================
// Cluster Types
// ============================================

export interface ClusterData {
    id: string;
    label: string;              // Auto-generated label (e.g., "Morning Focus")
    timeRange: [number, number]; // Hour range (e.g., [9, 11])
    avgTiredness: number;
    avgTension: number;
    pointCount: number;
    insight?: string;           // AI-generated insight (optional)
}

// ============================================
// Model State
// ============================================

export interface MLState {
    tirednessModel: string | null;  // Serialized RF model
    tensionModel: string | null;    // Serialized RF model
    clusters: ClusterData[];
    lastTrainedAt: number | null;
    trainingDataCount: number;
}
