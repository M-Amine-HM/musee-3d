"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useState } from "react";
import styles from "./museum.module.css";

const Scene = dynamic(() => import("./TechnologyMuseumScene"), {
  ssr: false,
  loading: () => <div className={styles.sceneLoading}>Preparing the museum…</div>,
});

const exhibitions = [
  { id: "intelligence", number: "01", title: "Artificial intelligence", short: "Intelligence, made visible", description: "Trace the connections behind neural networks, generative systems, and language models. Meet the tools changing how we create and solve problems.", color: "#58d9e8", position: [-7, 2.1, 0] },
  { id: "cloud", number: "02", title: "Cloud computing", short: "A world without edges", description: "Step inside the invisible infrastructure behind modern life: distributed data, resilient networks, and computing that scales across the planet.", color: "#87a9ff", position: [-2.2, 2.1, -7] },
  { id: "robotics", number: "03", title: "Robotics", short: "Machines in motion", description: "Explore the meeting point of engineering and perception, from precise industrial arms to robots designed to work alongside people.", color: "#f0bd75", position: [5, 2.1, -4] },
  { id: "quantum", number: "04", title: "Quantum technology", short: "Beyond the possible", description: "Discover a new way to compute and sense the world through quantum states, delicate instruments, and ideas still taking shape.", color: "#c1a0ff", position: [7, 2.1, 4] },
];

export default function MuseumExperience() {
  const [active, setActive] = useState(null);
  const [entered, setEntered] = useState(false);
  const select = useCallback((id) => { setActive(id); setEntered(true); window.scrollTo({ top: 0, behavior: "smooth" }); }, []);
  const exhibition = exhibitions.find((item) => item.id === active);
  return (
    <main className={`${styles.page} ${entered ? styles.entered : ""}`}>
      <div className={styles.canvas}><Scene active={active} entered={entered} exhibitions={exhibitions} onSelect={select} /></div>
      <div className={styles.vignette} aria-hidden="true" />
      <header className={styles.header}>
        <Link className={styles.brand} href="/museum" aria-label="Technology Museum home"><span className={styles.brandMark}>T</span><span>TECHNOLOGY<br />MUSEUM</span></Link>
        <nav className={styles.nav} aria-label="Main navigation">
          <a href="#exhibitions" onClick={() => setEntered(true)}>Exhibitions</a>
          <Link href="/musee">Musée du Futur</Link>
          <Link href="/">Main site</Link>
        </nav>
        <a href="#exhibitions" className={styles.menuButton} aria-label="Explore exhibitions" onClick={() => setEntered(true)}>Explore <span>↗</span></a>
      </header>

      {!entered ? (
        <section className={styles.hero} aria-labelledby="museum-title">
          <p className={styles.eyebrow}><span /> A MUSEUM FOR WHAT COMES NEXT</p>
          <h1 id="museum-title">TECHNOLOGY<br /><span>MUSEUM</span></h1>
          <p className={styles.subtitle}>Explore the technologies<br className={styles.desktopBreak} /> shaping tomorrow.</p>
          <div className={styles.heroActions}>
            <button type="button" className={styles.enterButton} onClick={() => select("intelligence")}>ENTER THE MUSEUM <span>↗</span></button>
            <a href="#exhibitions" className={styles.textButton} onClick={() => setEntered(true)}>Explore exhibitions <span>↓</span></a>
          </div>
          <div className={styles.heroFoot}><span>36°48′ N&nbsp; 10°10′ E</span><span>VIRTUAL COLLECTION · 2026</span><span>SCROLL TO EXPLORE</span></div>
        </section>
      ) : (
        <section className={styles.tourPanel} aria-live="polite">
          <button type="button" className={styles.backButton} onClick={() => { setActive(null); setEntered(false); }}>← <span>Entrance</span></button>
          {exhibition ? <><p className={styles.eyebrow}><span style={{ background: exhibition.color }} /> GALLERY {exhibition.number}</p><h1>{exhibition.title}</h1><p className={styles.subtitle}>{exhibition.description}</p></> : <><p className={styles.eyebrow}><span /> THE COLLECTION</p><h1>Choose your<br />next discovery.</h1><p className={styles.subtitle}>Select a gallery to move through the museum.</p></>}
        </section>
      )}

      <section className={styles.exhibitions} id="exhibitions" aria-labelledby="exhibitions-title">
        <div className={styles.sectionIntro}><p className={styles.eyebrow}><span /> FOUR WORLDS, ONE FUTURE</p><h2 id="exhibitions-title">Explore the collection</h2><p>Move through ideas shaping the next era of technology.</p></div>
        <div className={styles.cards}>{exhibitions.map((item) => <button key={item.id} className={`${styles.card} ${active === item.id ? styles.activeCard : ""}`} onClick={() => select(item.id)} style={{ "--gallery": item.color }}><span className={styles.cardNumber}>{item.number} <span>↗</span></span><span className={styles.cardTitle}>{item.title}</span><span className={styles.cardShort}>{item.short}</span></button>)}</div>
      </section>
      <footer className={styles.footer}><span>TECHNOLOGY MUSEUM</span><span>DESIGNED FOR TOMORROW</span><Link href="/">Return to the main site ↗</Link></footer>
    </main>
  );
}
