import React, { useEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { useLocation } from "react-router-dom"
import AnimatedLogo from "./AnimatedLogo"

// Global overlay shown briefly during route transitions, using the animated
// brand logo as a loading indicator. Skips the very first render.
export default function RouteLoader() {
  const location = useLocation()
  const [visible, setVisible] = useState(false)
  const firstRender = useRef(true)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    setVisible(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setVisible(false), 450)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [location.pathname])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-white/70 backdrop-blur-sm"
        >
          <AnimatedLogo />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

