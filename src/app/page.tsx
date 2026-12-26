import Hero from "@/components/hero"
import Navbar from "@/components/navbar"
import Achievements from "@/components/achievements"
import Projects from "@/components/projects"
import Experience from "@/components/experience"
import Skills from "@/components/skills"
import Footer from "@/components/footer"
import CustomCursor from "@/components/custom-cursor"
import GlobalSpotlight from "@/components/global-spotlight"
import SmoothScroll from "@/components/smooth-scroll"
import IntroGreeting from "@/components/intro-greeting"
import Flashlight from "@/components/flashlight"
import ScrollGauge from "@/components/scroll-gauge"
import GameHud from "@/components/game/game-hud"
import GameLibrary from "@/components/game/game-library"
import KillFeed from "@/components/game/kill-feed"
import ContactPanel from "@/components/contact-panel"
import Hush from "@/components/hush/hush"

export default function Home() {
  return (
    <SmoothScroll>
      <IntroGreeting />
      <main className="min-h-screen bg-background text-foreground overflow-x-clip">
        <CustomCursor />
        <Flashlight />
        <ScrollGauge />
        <GameHud />
        <KillFeed />
        <GlobalSpotlight />
        <Navbar />
        <Hero />
        <Achievements />
        <Experience />
        <Projects />
        <Skills />
        <GameLibrary />
        <Footer />
        <ContactPanel />
        <Hush />
      </main>
    </SmoothScroll>
  )
}

