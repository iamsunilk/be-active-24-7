import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CarFront,
  CheckCircle2,
  Clock3,
  Headphones,
  MapPin,
  ShieldCheck,

  Sparkles,
  Users,
  Wallet,
  Route,
} from "lucide-react";

const services = [
  {
    icon: <Clock3 size={23} />,
    title: "Hourly driver",
    description: "A professional driver for errands, meetings, shopping and city travel.",
    tag: "Flexible hours",
  },
  {
    icon: <Route size={23} />,
    title: "One-way & round trip",
    description: "Get a driver for a single drop or a return journey in your own car.",
    tag: "City rides",
  },
  {
    icon: <CarFront size={23} />,
    title: "Outstation travel",
    description: "Plan longer journeys with a driver for your out-of-city travel.",
    tag: "Plan ahead",
  },
  {
    icon: <Sparkles size={23} />,
    title: "Special occasions",
    description: "A convenient choice for events, late-night plans and family functions.",
    tag: "On your schedule",
  },
];

const steps = [
  ["01", "Tell us your trip", "Choose your service, pickup point, destination and preferred time."],
  ["02", "Get a driver", "We coordinate an available driver for your booking."],
  ["03", "Enjoy the journey", "Your driver drives your car while you sit back and relax."],
];

export default function Home() {
  return (
    <main className="marketing-home">
      <section className="marketing-hero">
        <div className="marketing-hero-grid">
          <div className="marketing-hero-copy">
            <div className="hero-kicker"><span className="kicker-dot" /> DRIVER ON DEMAND · CHENNAI</div>
            <h1>Your car.<br /><span>Your trusted driver.</span></h1>
            <p className="marketing-hero-lead">
              Wherever life takes you, get a professional driver to drive your own car.
              Book for a few hours, a full day or your next outstation trip.
            </p>
            <div className="marketing-hero-actions">
              <Link to="/book-ride" className="marketing-primary">Book a driver <ArrowRight size={18} /></Link>
              <Link to="/vehicles" className="marketing-text-link">Add your vehicle <ArrowUpRight size={17} /></Link>
            </div>
            <div className="hero-assurance">
              <span><ShieldCheck size={17} /> Driver verification process</span>
              <span><Clock3 size={17} /> Book around the clock</span>
            </div>
          </div>

          <div className="marketing-hero-visual" aria-label="BeActive 24/7 driver service illustration">
            <div className="visual-orbit orbit-one" />
            <div className="visual-orbit orbit-two" />
            <div className="visual-sun" />
            <div className="visual-road"><span /></div>
            <div className="visual-car"><CarFront size={150} strokeWidth={1.25} /></div>
            <div className="visual-float-card float-top"><span className="float-icon"><BadgeCheck size={19} /></span><span><strong>Driver-first service</strong><small>Care at every step</small></span></div>
            <div className="visual-float-card float-bottom"><span className="float-icon dark"><MapPin size={19} /></span><span><strong>Pickup at your location</strong><small>Across serviceable areas</small></span></div>
            <div className="visual-caption">BEACTIVE <b>24/7</b></div>
          </div>
        </div>
        <div className="hero-bottom-line"><span>THE CONVENIENCE OF A DRIVER, IN YOUR OWN CAR</span><span>CHENNAI · TAMIL NADU</span></div>
      </section>

      <section className="trust-strip" aria-label="Service highlights">
        <div><ShieldCheck /><span><strong>Safety-conscious</strong><small>Verification-led onboarding</small></span></div>
        <div><Clock3 /><span><strong>Flexible bookings</strong><small>Choose a time that works</small></span></div>
        <div><Wallet /><span><strong>Clear estimates</strong><small>Review fare before booking</small></span></div>
        <div><Headphones /><span><strong>Customer support</strong><small>Help when you need it</small></span></div>
      </section>

      <section className="marketing-section services-section" id="services">
        <div className="section-heading-row">
          <div><span className="section-eyebrow">DRIVER SERVICES</span><h2>A driver for every kind<br />of journey.</h2></div>
          <p>From everyday city travel to longer journeys, choose the service that fits your plans.</p>
        </div>
        <div className="service-grid">
          {services.map((service) => (
            <article className="service-card" key={service.title}>
              <div className="service-card-top"><span className="service-icon">{service.icon}</span><span className="service-tag">{service.tag}</span></div>
              <h3>{service.title}</h3><p>{service.description}</p>
              <Link to="/book-ride" aria-label={`Book ${service.title}`}>Book this service <ArrowUpRight size={16} /></Link>
            </article>
          ))}
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-inner">
          <div className="how-intro"><span className="section-eyebrow light">SIMPLE BOOKING</span><h2>Three steps.<br />One easy journey.</h2><p>You keep your car. We help arrange the driver. It's that simple.</p><Link to="/book-ride" className="marketing-light-link">Start your booking <ArrowRight size={17} /></Link></div>
          <div className="steps-list">{steps.map(([number, title, description]) => <article className="step-item" key={number}><span className="step-number">{number}</span><div><h3>{title}</h3><p>{description}</p></div><CheckCircle2 className="step-check" size={21} /></article>)}</div>
        </div>
      </section>

      <section className="safety-section" id="about">
        <div className="safety-visual"><div className="safety-ring"><ShieldCheck size={82} strokeWidth={1.1} /></div><div className="safety-note"><BadgeCheck size={18} /> Responsible driver onboarding</div></div>
        <div className="safety-copy"><span className="section-eyebrow">YOUR JOURNEY MATTERS</span><h2>Comfort starts<br />with confidence.</h2><p>We believe a good journey begins with a dependable driver. Our driver onboarding process is designed to review identity, driving credentials and suitability before drivers are made available.</p><ul><li><CheckCircle2 size={18} /> Identity and licence checks</li><li><CheckCircle2 size={18} /> Driver onboarding and review</li><li><CheckCircle2 size={18} /> Booking support when you need it</li></ul><Link to="/support" className="safety-link">Know more about our service <ArrowUpRight size={17} /></Link></div>
      </section>

      <section className="city-band"><div className="city-icon"><MapPin size={25} /></div><div><span className="section-eyebrow light">STARTING IN CHENNAI</span><h2>Your city. Your schedule. Your driver.</h2><p>Check availability for your pickup area and preferred time while booking.</p></div><Link to="/book-ride" className="city-button">Check availability <ArrowRight size={17} /></Link></section>

      <section className="final-cta"><div className="cta-mark"><CarFront size={29} /></div><span className="section-eyebrow">READY WHEN YOU ARE</span><h2>Make every journey<br />a little easier.</h2><p>Book a professional driver for your own car with BeActive 24/7.</p><Link to="/book-ride" className="marketing-primary">Book your driver <ArrowRight size={18} /></Link><div className="cta-footnote"><Users size={15} /> Create an account to manage your bookings online</div></section>
    </main>
  );
}
