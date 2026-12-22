import { useState } from 'react';
import Nav from './components/Nav';
import Loader from './components/Loader';
import HeroCar from './components/HeroCar';
import Marquee from './components/Marquee';
import About from './components/About';
import CarSection from './components/CarSection';
import News from './components/News';
import Closing from './components/Closing';
import Footer from './components/Footer';
import { useSmoothScroll } from './lib/motion';

const BAND = [
  'Aerodynamics', 'Chassis', 'Powertrain', 'Electronics', 'Vehicle dynamics',
  'Thermal', 'Unsprung masses', 'Digital production', 'Drivers', 'Management',
];

export default function App() {
  const [ready, setReady] = useState(false);
  useSmoothScroll();

  return (
    <div className="min-h-screen bg-night">
      <Loader onDone={() => setReady(true)} />
      <div className={ready ? '' : 'pointer-events-none select-none'}>
        <Nav />
        <main>
          <HeroCar />
          <Marquee items={BAND} />
          <About />
          <CarSection />
          <News />
          <Closing />
        </main>
        <Footer />
      </div>
    </div>
  );
}
