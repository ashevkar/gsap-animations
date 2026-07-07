// Make ScrollTrigger aware of GSAP so scroll-driven animations work
gsap.registerPlugin(ScrollTrigger);

document.addEventListener("DOMContentLoaded", () => {

  // ─────────────────────────────────────────────
  // CUSTOM CURSOR
  // Two-layer cursor: a sharp dot (cursor) that
  // snaps instantly, and a larger circle (follower)
  // that lags behind for a smooth trailing effect.
  // ─────────────────────────────────────────────
  const cursor = document.querySelector(".cursor");
  const follower = document.querySelector(".cursor-follower");

  // Current mouse position (mx, my) and follower's
  // interpolated position (fx, fy)
  let mx = 0, my = 0, fx = 0, fy = 0;

  // Snap the dot instantly to the mouse position
  document.addEventListener("mousemove", (e) => {
    mx = e.clientX;
    my = e.clientY;
    gsap.set(cursor, { x: mx, y: my });
  });

  // Every frame, move the follower 10% of the way
  // toward the mouse — this creates the easing lag
  (function tickFollower() {
    fx += (mx - fx) * 0.1;
    fy += (my - fy) * 0.1;
    gsap.set(follower, { x: fx, y: fy });
    requestAnimationFrame(tickFollower); // loop forever
  })();

  // On interactive elements: expand the follower ring
  // and hide the dot so the ring acts as the cursor
  document.querySelectorAll("a, button, .img").forEach((el) => {
    el.addEventListener("mouseenter", () => {
      gsap.to(follower, { scale: 2.2, opacity: 0.25, duration: 0.3 });
      gsap.to(cursor, { scale: 0, duration: 0.2 });
    });
    el.addEventListener("mouseleave", () => {
      gsap.to(follower, { scale: 1, opacity: 1, duration: 0.3 });
      gsap.to(cursor, { scale: 1, duration: 0.2 });
    });
  });


  // ─────────────────────────────────────────────
  // LENIS SMOOTH SCROLL
  // Lenis replaces the browser's native scroll with
  // a buttery eased version. We hook it into GSAP's
  // ticker so ScrollTrigger always reads the correct
  // scroll position on each animation frame.
  // ─────────────────────────────────────────────
  const lenis = new Lenis();

  // Tell ScrollTrigger to recalculate whenever Lenis scrolls
  lenis.on("scroll", ScrollTrigger.update);

  // Drive Lenis from GSAP's global ticker (converts
  // GSAP's seconds-based time to milliseconds for Lenis)
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });

  // Prevent GSAP from dropping frames during heavy load,
  // which would cause ScrollTrigger jumps
  gsap.ticker.lagSmoothing(0);


  // ─────────────────────────────────────────────
  // HERO ENTRANCE ANIMATIONS
  // Staggered fade-up timeline that plays once on
  // page load. Each element starts invisible (opacity 0)
  // and shifted down (y), then animates into place.
  // The second argument is the absolute start time
  // within the timeline (in seconds).
  // ─────────────────────────────────────────────
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.from(".hero-eyebrow", { opacity: 0, y: 18, duration: 1 }, 0.2)   // label + rule line
    .from(".hero-header h1", { opacity: 0, y: 55, duration: 1.4 }, 0.4) // big heading
    .from(".hero-copy h3", { opacity: 0, y: 28, duration: 1.1 }, 0.7)  // body copy
    .from(".scroll-cue", { opacity: 0, duration: 0.9 }, 1.1);           // "scroll to explore"

  // Hero image subtly scales down from slightly zoomed-in
  // to its natural size — gives a cinematic feel on load
  gsap.from(".hero-img img", { scale: 1.12, duration: 2.2, ease: "power2.out" });


  // ─────────────────────────────────────────────
  // WORD-BY-WORD OPACITY SPLIT
  // Splits the hero copy paragraph into individual
  // <span class="word"> elements so we can animate
  // each word's opacity independently during scroll.
  // ─────────────────────────────────────────────
  const heroCopyEl = document.querySelector(".hero-copy h3");
  const heroCopyWords = heroCopyEl.textContent
    .trim()
    .split(/\s+/)                                        // split on whitespace
    .map((word) => `<span class="word">${word}</span>`); // wrap each word
  heroCopyEl.innerHTML = heroCopyWords.join(" ");

  // Collect all word spans as a GSAP-friendly array
  const heroCopySplit = gsap.utils.toArray(".hero-copy .word");

  // Track whether the copy block is currently hidden so
  // we don't fire redundant GSAP tweens every frame
  let isHeroCopyHidden = false;


  // ─────────────────────────────────────────────
  // HERO SCROLL SEQUENCE
  // Pins the hero section for 3.5× the viewport height
  // of scroll distance, then runs a multi-phase animation
  // driven by scroll progress (0 → 1).
  //
  // Phase breakdown:
  //  0.00 – 0.29  →  hero heading slides up and off screen
  //  0.29 – 0.50  →  hero copy words fade in one by one
  //  0.50 – 0.64  →  words fully visible (hold)
  //  0.64 +       →  entire copy block fades out
  //  0.71 – 1.00  →  hero image shrinks from full-screen
  //                   to a small 150×150 thumbnail
  // ─────────────────────────────────────────────
  ScrollTrigger.create({
    trigger: ".hero",
    start: "top top",                        // pin when hero hits top of viewport
    end: `+${window.innerHeight * 3.5}px`,   // stay pinned for 3.5 scroll lengths
    pin: true,
    pinSpacing: false,  // don't push content below — about section overlaps
    scrub: 1,           // 1-second lag so scroll feels weighty, not instant

    onUpdate: (self) => {
      const progress = self.progress; // 0 at start, 1 at end

      // --- Phase 1: slide the heading upward ---
      // Normalise progress to 0→1 within the 0–0.29 window
      const heroHeaderProgress = Math.min(progress / 0.29, 1);
      // Move it 100% of its own height upward (off screen)
      gsap.to(".hero-header", { yPercent: 100 * -heroHeaderProgress });

      // --- Phase 2: reveal words one by one ---
      // Normalise progress to 0→1 within the 0.29–0.50 window
      const herowordsProgress = Math.max(0, Math.min((progress - 0.29) / 0.21, 1));
      const totalwords = heroCopySplit.length;

      heroCopySplit.forEach((word, i) => {
        // Each word occupies an equal slice of the 0→1 range
        const wordStart = i / totalwords;
        const wordEnd = (i + 1) / totalwords;

        // Map the global words-progress into this word's local 0→1 range
        const wordopacity = Math.max(
          0,
          Math.min((herowordsProgress - wordStart) / (wordEnd - wordStart), 1),
        );

        gsap.set(word, { opacity: wordopacity });
      });

      // --- Phase 3: fade the copy block out after progress 0.64 ---
      // Uses a boolean flag so the gsap.to tween fires only once,
      // not on every scroll tick (which would spam animations)
      if (progress > 0.64 && !isHeroCopyHidden) {
        isHeroCopyHidden = true;
        gsap.to(".hero-copy h3", { opacity: 0, duration: 0.2 });
      } else if (progress <= 0.64 && isHeroCopyHidden) {
        isHeroCopyHidden = false;
        gsap.to(".hero-copy h3", { opacity: 1, duration: 0.2 });
      }

      // --- Phase 4: shrink the hero image to a thumbnail ---
      // Normalise progress to 0→1 within the 0.71–1.00 window
      const heroImgProgress = Math.max(0, Math.min((progress - 0.71) / 0.29, 1));

      // Interpolate width, height, and border-radius between their
      // full-screen values and the final 150px thumbnail values
      const heroImgWidth = gsap.utils.interpolate(window.innerWidth, 100, heroImgProgress);
      const heroImgHeight = gsap.utils.interpolate(window.innerHeight, 100, heroImgProgress);
      const heroImgBorderRadius = gsap.utils.interpolate(0, 14, heroImgProgress);
      const heroImgTop = gsap.utils.interpolate(0, 100, heroImgProgress);

      gsap.set(".hero-img", {
        width: heroImgWidth,
        height: heroImgHeight,
        borderRadius: heroImgBorderRadius,
        top: heroImgTop,
      });
    },
  });


  // ─────────────────────────────────────────────
  // ABOUT SECTION — PARALLAX COLUMNS
  // The four image columns move at different speeds
  // as the about section scrolls past the viewport.
  // Outer columns (1 & 4) travel further (-350px)
  // than inner columns (2 & 3) (-180px), creating
  // a depth illusion where edges feel "closer".
  // ─────────────────────────────────────────────
  const aboutImgCols = [
    { id: "#about-imgs-col-1", y: -480 }, // far-left  — moves most
    { id: "#about-imgs-col-2", y: -320 }, // near-left — moves less
    { id: "#about-imgs-col-3", y: -320 }, // near-right — moves less
    { id: "#about-imgs-col-4", y: -480 }, // far-right  — moves most
  ];

  aboutImgCols.forEach(({ id, y }) => {
    gsap.to(id, {
      y, // animate translateY to this value
      scrollTrigger: {
        trigger: ".about",
        start: "top bottom",   // begin when about section enters the bottom of viewport
        end: "bottom top",     // end when about section leaves the top of viewport
        scrub: true,           // tightly tied to scroll position, no lag
      },
    });
  });


  // ─────────────────────────────────────────────
  // ABOUT HEADER — FADE IN + PARALLAX
  // The centred text block fades up into view once
  // the about section is 60% up the viewport.
  // A separate scrubbed tween moves it upward at a
  // mid-speed parallax rate as the section scrolls.
  // ─────────────────────────────────────────────
  gsap.from(".about-header", {
    opacity: 0,
    y: 30,
    duration: 1,
    ease: "power2.out",
    scrollTrigger: {
      trigger: ".about",
      start: "top 60%",
      toggleActions: "play none none reverse",
    },
  });

  gsap.to(".about-header", {
    y: -120,
    scrollTrigger: {
      trigger: ".about",
      start: "top bottom",
      end: "bottom top",
      scrub: true,
    },
  });


  // ─────────────────────────────────────────────
  // OUTRO — FADE IN
  // The closing "Thank you" block fades up when
  // it's 70% up the viewport.
  // ─────────────────────────────────────────────
  gsap.from(".outro-inner", {
    opacity: 0,
    y: 40,
    duration: 1.2,
    ease: "power3.out",
    scrollTrigger: {
      trigger: ".outro",
      start: "top 70%",
      toggleActions: "play none none reverse",
    },
  });

});
