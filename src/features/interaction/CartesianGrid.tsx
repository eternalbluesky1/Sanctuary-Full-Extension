import { useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useEnergyStore } from '../monitor';
import { cn } from '../../utils';

interface CartesianGridProps {
    size?: number;
    className?: string;
}

export function CartesianGrid({ size = 240, className }: CartesianGridProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const { energyState, setEnergyState } = useEnergyStore();
    const [isHovering, setIsHovering] = useState(false);

    // Convert energy state (-1 to 1) to pixel position
    const stateToPixel = useCallback(
        (mind: number, body: number) => ({
            x: ((body + 1) / 2) * size,  // body is X axis (left=tired, right=fresh)
            y: ((1 - mind) / 2) * size,  // mind is Y axis (top=sharp, bottom=foggy), inverted
        }),
        [size]
    );

    // Convert pixel position to energy state (-1 to 1)
    const pixelToState = useCallback(
        (x: number, y: number) => ({
            body: (x / size) * 2 - 1,    // X -> body
            mind: 1 - (y / size) * 2,    // Y -> mind (inverted)
        }),
        [size]
    );

    const handleClick = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            if (!containerRef.current) return;

            const rect = containerRef.current.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            const { mind, body } = pixelToState(x, y);
            setEnergyState(mind, body);
        },
        [pixelToState, setEnergyState]
    );

    const currentPos = stateToPixel(energyState.mind, energyState.body);

    return (
        <div
            ref={containerRef}
            onClick={handleClick}
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            className={cn(
                'relative cursor-crosshair select-none',
                'border border-white/10 rounded-lg',
                'bg-sanctuary-light/30',
                className
            )}
            style={{ width: size, height: size }}
        >
            {/* Crosshair SVG background */}
            <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox={`0 0 ${size} ${size}`}
            >
                {/* Vertical center line */}
                <line
                    x1={size / 2}
                    y1={0}
                    x2={size / 2}
                    y2={size}
                    stroke="currentColor"
                    strokeOpacity={0.1}
                    strokeWidth={1}
                    strokeDasharray="4 4"
                />
                {/* Horizontal center line */}
                <line
                    x1={0}
                    y1={size / 2}
                    x2={size}
                    y2={size / 2}
                    stroke="currentColor"
                    strokeOpacity={0.1}
                    strokeWidth={1}
                    strokeDasharray="4 4"
                />
            </svg>

            {/* Labels */}
            <span className="absolute top-2 left-1/2 -translate-x-1/2 text-xs text-white/50 pointer-events-none">
                Mind Sharp
            </span>
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-white/50 pointer-events-none">
                Mind Foggy
            </span>
            <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-white/50 pointer-events-none writing-mode-vertical">
                Body Tired
            </span>
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-white/50 pointer-events-none writing-mode-vertical">
                Body Fresh
            </span>

            {/* Glowing dot indicator */}
            <motion.div
                className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                animate={{
                    left: currentPos.x,
                    top: currentPos.y,
                    scale: isHovering ? 1.2 : 1,
                }}
                transition={{
                    type: 'spring',
                    stiffness: 300,
                    damping: 20,
                }}
            >
                {/* Outer glow */}
                <div className="absolute inset-0 rounded-full bg-accent-warm/30 blur-sm" />
                {/* Inner dot */}
                <div className="absolute inset-1 rounded-full bg-accent-warm shadow-lg shadow-accent-warm/50" />
            </motion.div>
        </div>
    );
}

export default CartesianGrid;
