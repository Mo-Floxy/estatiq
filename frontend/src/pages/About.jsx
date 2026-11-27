import { Link } from 'react-router-dom'
import { ArrowRight, Eye, HeartHandshake, LineChart } from 'lucide-react'
import SectionHeading from '../components/SectionHeading'

const values = [
  { icon: Eye, title: 'Clarity', text: 'Clear information, honest presentation and no inflated claims.' },
  { icon: HeartHandshake, title: 'Trust', text: 'Relationships built on discretion, care and follow-through.' },
  { icon: LineChart, title: 'Insight', text: 'Considered technology that makes discovery more intuitive.' },
]

export default function About() {
  return (
    <>
      <section className="page-hero page-hero--about">
        <div className="container">
          <span className="eyebrow eyebrow--light">About ESTATIQ</span>
          <h1>Find Your Space. Experience the Extraordinary.</h1>
          <p>
            ESTATIQ is a property discovery platform built around a simple belief: finding a home
            should feel considered, inspiring and refreshingly clear.
          </p>
        </div>
      </section>

      <section className="section section--white">
        <div className="container about-split">
          <div className="about-split__image">
            <img
              src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1300&q=85"
              alt="Refined contemporary interior"
              loading="lazy"
            />
          </div>
          <div className="about-split__copy">
            <span className="eyebrow">Our Story</span>
            <h2>A more thoughtful way to discover property.</h2>
            <p>
              We bring together exceptional architecture, trusted local knowledge and intuitive
              technology. Our platform is designed to reduce noise and elevate the moments that
              matter — the first impression, the careful comparison and the confident decision.
            </p>
            <p>
              From Lagos island apartments to Dubai penthouses and London townhouses, ESTATIQ is
              built for people who see property as more than a transaction.
            </p>
            <Link to="/properties" className="btn btn--dark">Explore the Collection <ArrowRight size={17} /></Link>
          </div>
        </div>
      </section>

      <section className="section section--ivory">
        <div className="container">
          <SectionHeading eyebrow="What We Value" title="Built on the Right Principles" />
          <div className="value-grid">
            {values.map(({ icon: Icon, title, text }) => (
              <div key={title} className="value-card">
                <span><Icon size={24} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="about-stats">
        <div className="container about-stats__grid">
          <div><strong>5</strong><span>Cities in the demo collection</span></div>
          <div><strong>12</strong><span>Sample properties</span></div>
          <div><strong>4</strong><span>Featured advisors</span></div>
          <div><strong>1</strong><span>Considered experience</span></div>
        </div>
      </section>
    </>
  )
}
