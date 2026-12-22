import { useState } from 'react';
import Nav from './components/Nav';
import Loader from './components/Loader';
import HeroCar from './components/HeroCar';
import Marquee from './components/Marquee';
import About from './components/About';
import News from './components/News';
import CarSection from './components/CarSection';
import Partners from './components/Partners';
import Join from './components/Join';
import Footer from './components/Footer';
import { useSmoothScroll } from './lib/motion';

const BAND = [
  'Aerodynamics',
  'Chassis',
  'Powertrain',
  'Electronics',
  'Vehicle dynamics',
  'Thermal management',
  'Unsprung masses & geartrain',
  'Digital production',
  'Drivers',
  'Management',
];

export default function App() {
  const [ready, setReady] = useState(false);
  useSmoothScroll();

  return (
    <div className="min-h-screen bg-obsidian-deep">
      <Loader onDone={() => setReady(true)} />
      {/* The page is built and laid out behind the loader -- only its
          visibility waits. Mounting it after the loader would start the
          hero's entrance on an empty screen and cost a layout at the worst
          possible moment. */}
      <div className={ready ? '' : 'pointer-events-none select-none'}>
        <Nav />
        <main>
          <HeroCar />
          <Marquee items={BAND} />
          <About />
          <CarSection />
          <News />
          <Partners />
          <Join />
        </main>
        <Footer />
      </div>
    </div>
  );
}
