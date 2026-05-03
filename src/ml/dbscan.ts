/**
 * DBSCAN Clustering Wrapper
 * Subspace clustering for pattern discovery
 */

import { DBSCAN_CONFIG } from '../constants/mlConfig';
import type { ClusterData } from '../types/ml';

// Note: ml-dbscan needs to be installed: npm install ml-dbscan
// import DBSCAN from 'ml-dbscan';

// ============================================
// Types
// ============================================

export interface ClusterResult {
    clusterId: number;
    points: number[][];
    centroid: number[];
}

export interface SubspaceClusteringResult {
    projection: string;
    clusters: ClusterResult[];
}

// ============================================
// Core DBSCAN
// ============================================

/**
 * Run DBSCAN clustering on 2D data points
 * Uses mock implementation until ml-dbscan is installed
 */
export function runDBSCAN(data: number[][]): ClusterResult[] {
    if (data.length < DBSCAN_CONFIG.minPoints) {
        console.warn(`[DBSCAN] Not enough data points: ${data.length}`);
        return [];
    }

    // TODO: When ml-dbscan is installed, use dynamic import:
    // const DBSCAN = (await import('ml-dbscan')).default;
    // const dbscan = new DBSCAN(DBSCAN_CONFIG.epsilon, DBSCAN_CONFIG.minPoints);
    // const clusters = dbscan.run(data);

    console.log('[DBSCAN] Using mock clustering (install ml-dbscan for full functionality)');
    return mockDBSCAN(data);
}

// ============================================
// Subspace Clustering
// ============================================

/**
 * Run DBSCAN on multiple 2D projections
 * Each projection shares time axis with different metric
 */
export function runSubspaceClustering(
    timestamps: number[],  // Normalized time (0-1)
    switchRates: number[],
    switchCounts: number[],
    entropy: number[]
): SubspaceClusteringResult[] {
    const results: SubspaceClusteringResult[] = [];

    // Projection 1: Time × Switch Rate
    if (timestamps.length === switchRates.length) {
        const data = timestamps.map((t, i) => [t, switchRates[i]]);
        results.push({
            projection: 'time_switchRate',
            clusters: runDBSCAN(data),
        });
    }

    // Projection 2: Time × Switch Count
    if (timestamps.length === switchCounts.length) {
        const data = timestamps.map((t, i) => [t, normalizeArray(switchCounts)[i]]);
        results.push({
            projection: 'time_switchCount',
            clusters: runDBSCAN(data),
        });
    }

    // Projection 3: Time × Entropy
    if (timestamps.length === entropy.length) {
        const data = timestamps.map((t, i) => [t, entropy[i]]);
        results.push({
            projection: 'time_entropy',
            clusters: runDBSCAN(data),
        });
    }

    return results;
}

// ============================================
// Cluster Labeling
// ============================================

/**
 * Generate human-readable labels for clusters
 */
export function labelCluster(cluster: ClusterResult): ClusterData {
    const timeValues = cluster.points.map(p => p[0] * 24); // Denormalize to hours
    const minHour = Math.floor(Math.min(...timeValues));
    const maxHour = Math.ceil(Math.max(...timeValues));

    // Generate time-based label
    let label = 'Pattern';
    if (minHour >= 6 && maxHour <= 12) label = 'Morning Pattern';
    else if (minHour >= 12 && maxHour <= 17) label = 'Afternoon Pattern';
    else if (minHour >= 17 && maxHour <= 21) label = 'Evening Pattern';
    else if (minHour >= 21 || maxHour <= 6) label = 'Night Pattern';

    return {
        id: `cluster-${cluster.clusterId}`,
        label,
        timeRange: [minHour, maxHour],
        avgTiredness: 0, // To be filled with check-in data
        avgTension: 0,
        pointCount: cluster.points.length,
    };
}

// ============================================
// Utilities
// ============================================

function computeCentroid(points: number[][]): number[] {
    if (points.length === 0) return [];
    const dims = points[0].length;
    return Array.from({ length: dims }, (_, d) =>
        points.reduce((sum, p) => sum + p[d], 0) / points.length
    );
}

function normalizeArray(arr: number[]): number[] {
    const min = Math.min(...arr);
    const max = Math.max(...arr);
    const range = max - min || 1;
    return arr.map(v => (v - min) / range);
}

/**
 * Mock DBSCAN for development without library
 */
function mockDBSCAN(data: number[][]): ClusterResult[] {
    // Simple mock: group by time buckets
    const buckets: Map<number, number[][]> = new Map();

    for (const point of data) {
        const timeBucket = Math.floor(point[0] * 4); // 4 buckets per day
        if (!buckets.has(timeBucket)) {
            buckets.set(timeBucket, []);
        }
        buckets.get(timeBucket)!.push(point);
    }

    const results: ClusterResult[] = [];
    let idx = 0;

    for (const [, points] of buckets) {
        if (points.length >= DBSCAN_CONFIG.minPoints) {
            results.push({
                clusterId: idx++,
                points,
                centroid: computeCentroid(points),
            });
        }
    }

    return results;
}
