import Nav from './components/Nav';
import Hero from './components/Hero';
import About from './components/About';
import News from './components/News';
import CarSection from './components/CarSection';
import Partners from './components/Partners';
import Join from './components/Join';
import Footer from './components/Footer';

export default function App() {
  return (
    <div className="min-h-screen bg-ink">
      <Nav />
      <main>
        <Hero />
        <About />
        <CarSection />
      <News />
        <Partners />
        <Join />
      </main>
      <Footer />
    </div>
  );
}