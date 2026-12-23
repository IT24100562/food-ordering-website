import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { api } from "../services/api";
import { useCart } from "../context/CartContext";
import { formatCurrency } from "../utils/currency";

const orbitItems = [
  { src: "/food-ring-1.jpg", alt: "Seasoned grilled chicken" },
  { src: "/food-ring-2.jpg", alt: "Rice platter with chicken" },
  { src: "/food-ring-3.jpg", alt: "Creamy yellow curry" },
  { src: "/food-ring-4.jpg", alt: "Crispy fried bites" },
  { src: "/food-ring-5.jpg", alt: "Vegetable stir fry with egg" },
  { src: "/food-ring-6.jpg", alt: "Charred chicken platter" }
];

function FoodOrbit() {
  const videoRef = useRef(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(motionPreference.matches);

    motionPreference.addEventListener("change", updatePreference);
    return () => motionPreference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    if (prefersReducedMotion) {
      video.pause();
      return;
    }

    video.play().catch((error) => {
      if (error.name !== "NotAllowedError") {
        console.error("Could not play the food showcase video.", error);
      }
    });
  }, [prefersReducedMotion]);

  return (
    <div className="food-orbit" role="group" aria-label="Rotating signature food showcase">
      <div className="food-orbit-ring">
        {orbitItems.map((item, index) => (
          <div className={`food-orbit-item orbit-${index + 1}`} key={item.src}>
            <img src={item.src} alt={item.alt} loading="lazy" />
          </div>
        ))}
      </div>
      <div className="food-orbit-center">
        <video
          ref={videoRef}
          autoPlay={!prefersReducedMotion}
          muted
          loop
          playsInline
          preload="metadata"
          poster="/about-food-featured.svg"
          aria-label="Dine n me signature dish video"
        >
          <source src="/ring-center.mp4" type="video/mp4" />
        </video>
      </div>
    </div>
  );
}

function HomePage() {
  const [restaurant, setRestaurant] = useState(null);
  const [highlights, setHighlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { addItem } = useCart();

  useEffect(() => {
    Promise.all([api.getRestaurant(), api.getMenu()])
      .then(([restaurantData, items]) => {
        setRestaurant(restaurantData);
        setHighlights(items.slice(0, 3));
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  const spotlight = highlights[0];

  return (
    <main>
      <section className="home-hero">
        <video
          className="hero-image"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="Hero background video"
        >
          <source src="/home-hero.mp4" type="video/mp4" />
        </video>
        <div className="hero-gradient" />
        <div className="hero-center">
          <span className="hero-kicker">A New Era of Gastronomy</span>
          <h1 className="hero-title">Fine Dining Delivered.</h1>
          <p className="hero-subtitle">
            {restaurant?.tagline ||
              "Experience the artistry of a Michelin-starred kitchen in the comfort of your private sanctuary."}
          </p>
          <div className="hero-actions">
            <Link to="/menu" className="btn-primary pill">Order Now</Link>
            <a href="/#story" className="btn-secondary pill">Our Story</a>
          </div>
        </div>
      </section>

      <section className="section container-narrow">
        <div className="section-row">
          <div>
            <p className="eyebrow">Chef's Specials</p>
            <h2>Hand-selected seasonal masterpieces</h2>
          </div>
          <div className="ghost-arrows">
            <button type="button" aria-label="previous"><span className="material-symbols-outlined">chevron_left</span></button>
            <button type="button" aria-label="next"><span className="material-symbols-outlined">chevron_right</span></button>
          </div>
        </div>
        <div className="special-grid">
          {loading ? <p className="subtle-copy">Loading chef selections...</p> : null}
          {error ? <p className="error-message" role="alert">{error}</p> : null}
          {!loading && !error && !highlights.length
            ? <p className="empty-state">No chef selections are available right now.</p>
            : null}
          {highlights.map((item) => (
            <article className="special-card glass" key={item.id}>
              <img src={item.image} alt={item.name} loading="lazy" />
              <div className="special-body">
                <div className="special-tag-wrap">
                  <span className="special-tag">{item.category}</span>
                </div>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <div className="special-foot-row">
                  <strong>{formatCurrency(item.price)}</strong>
                  <button
                    type="button"
                    className="round-icon"
                    aria-label={`Add ${item.name} to cart`}
                    onClick={() => addItem(item.id)}
                  >
                    <span className="material-symbols-outlined">add</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="food-orbit-showcase container-narrow" aria-labelledby="food-orbit-title">
        <div className="food-orbit-copy">
          <p className="eyebrow">Signature dishes showcase</p>
          <h2 id="food-orbit-title">A taste of the extraordinary.</h2>
          <p className="subtle-copy">
            Explore a selection of dishes crafted with care, fresh ingredients and a little
            Epicurean Noir flair.
          </p>
          <Link to="/menu" className="btn-secondary pill">Explore the Menu</Link>
        </div>
        <FoodOrbit />
      </section>

      <section className="heritage-block" id="story">
        <div className="container-narrow heritage-grid">
          <div className="heritage-media">
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDFSbhA2DoF0DQru_opX08BlIJ0XXbb-M3FHgISjHddv948h1tNcEqM_CinYy_7QDWc11M5rry5gM_ZDwT7y4M5Ma5kBMuMANiLmDFdW2c-uj1JwFJSXp3QRWgDvwMWPjcWsUvuyUwFZFqJaIKsrx5eK7EryFISio9eE1kLs2_JaoeXROq86vq4ODO1TxaJdIvCpdrhq4JE0o5M_2jUcNbG-Xd2SC83755ZpQRPSlJOskNqK2QwajAwk2PgxKTP3qj6b7EbGMpRjWMp"
              alt="Chef preparing a dish"
            />
            <div className="heritage-stat glass">
              <strong>15 Years</strong>
              <p>Of culinary excellence and Michelin-level standards across three continents.</p>
            </div>
          </div>
          <div className="heritage-copy" id="private-dining">
            <p className="eyebrow">Our heritage</p>
            <h2>The Art of the Noir Dinner.</h2>
            <p>
              Founded on the principle that exceptional food should not be confined to a dining
              room, Dine n me brings meticulous detail and avant-garde gastronomy to your doorstep.
            </p>
            <p>
              Every dish is prepared a la minute using zero-mile sourcing and traditional techniques
              fused with modern molecular gastronomy.
            </p>
            <div className="heritage-points">
              <span><span className="material-symbols-outlined">restaurant</span> Artisan quality</span>
              <span><span className="material-symbols-outlined">temp_preferences_custom</span> Perfect temp</span>
            </div>
          </div>
        </div>
      </section>

      <section className="testimonial-band" id="reservations">
        <div className="container-small testimonial-wrap">
          <span className="material-symbols-outlined quote-icon">format_quote</span>
          <blockquote>
            An unparalleled experience. The Wagyu arrived at the perfect temperature, and the
            presentation was as if I were sitting in their flagship bistro.
          </blockquote>
          <p className="quote-author">Julian Thorne, Food Critic</p>
        </div>
      </section>

      <section className="container-narrow callout-strip">
        <div>
          <p className="eyebrow">Private dining at home</p>
          <h2>{spotlight ? `Tonight's Highlight: ${spotlight.name}` : "Reserve A Signature Experience"}</h2>
        </div>
        <Link to="/menu" className="btn-primary">Explore the Menu</Link>
      </section>
    </main>
  );
}

export default HomePage;
