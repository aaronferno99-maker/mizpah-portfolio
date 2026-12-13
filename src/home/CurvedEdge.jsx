import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

// The top edge of a scene bulges while it slides up over the one before, and is flat at both ends
export default function CurvedEdge({ color, still }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start start'] });
  const scaleY = useTransform(scrollYProgress, (value) => Math.sin(Math.PI * value));
  return (
    <div ref={ref} className="curved-edge" aria-hidden="true">
      {!still && <motion.div style={{ scaleY, backgroundColor: color }} />}
    </div>
  );
}
