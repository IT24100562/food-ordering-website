---
name: Epicurean Noir
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#393939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#20201f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353535'
  on-surface: '#e5e2e1'
  on-surface-variant: '#bccbb4'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#869580'
  outline-variant: '#3d4a39'
  surface-tint: '#4ce346'
  primary: '#55ea4d'
  on-primary: '#003a03'
  primary-container: '#32cd32'
  on-primary-container: '#005105'
  inverse-primary: '#006e0a'
  secondary: '#c8c6c5'
  on-secondary: '#313030'
  secondary-container: '#4a4949'
  on-secondary-container: '#bab8b7'
  tertiary: '#cdcdcd'
  on-tertiary: '#2f3131'
  tertiary-container: '#b1b2b2'
  on-tertiary-container: '#434545'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#75ff68'
  primary-fixed-dim: '#4ce346'
  on-primary-fixed: '#002201'
  on-primary-fixed-variant: '#005306'
  secondary-fixed: '#e5e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1c1b1b'
  on-secondary-fixed-variant: '#474646'
  tertiary-fixed: '#e2e2e2'
  tertiary-fixed-dim: '#c6c6c7'
  on-tertiary-fixed: '#1a1c1c'
  on-tertiary-fixed-variant: '#454747'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353535'
typography:
  display-lg:
    fontFamily: Noto Serif
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Noto Serif
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
  headline-md:
    fontFamily: Noto Serif
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-lg:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 12px
  md: 24px
  lg: 40px
  xl: 64px
  gutter: 20px
  margin: 24px
---

## Brand & Style

The design system is rooted in an "Epicurean Noir" aesthetic—a fusion of high-end hospitality and modern digital precision. It targets a discerning audience that values culinary excellence and seamless service. The UI evokes a sense of evening elegance, much like a candlelit dinner in a modern bistro.

The primary style is **Minimalism** with **Glassmorphism** accents. By utilizing heavy whitespace (or "dark space") and a restricted, high-contrast palette, the product allows photography to become the focal point. Translucent layers provide a sense of depth and physical presence, suggesting a premium, tactile experience.

## Colors

The palette is anchored by the vibrant lime green from the logo, used strategically as a high-visibility accent for calls to action and critical interactive states. This "Electric Lime" provides an appetizing contrast against the deep charcoal and black backgrounds, ensuring clarity in low-light environments.

- **Primary:** Electric Lime (#32CD32) - reserved for primary buttons, selection states, and success indicators.
- **Surface:** Obsidian Black (#121212) - the base background for the entire application.
- **Secondary Surface:** Charcoal Gray (#1A1A1A) - used for card containers and input fields to create subtle depth.
- **On-Surface:** Pure White (#FFFFFF) - utilized for primary typography to ensure maximum legibility.
- **Muted:** Slate Gray (#888888) - used for secondary information and disabled states.

## Typography

This design system employs a sophisticated typographic pairing to balance heritage and modern efficiency. 

**Noto Serif** is used for all major headlines and product names. Its elegant curves and sharp serifs convey a sense of artisanal quality and culinary tradition. **Manrope** is used for body copy, navigational elements, and ordering flows. Its balanced, geometric proportions ensure high legibility on mobile devices during the fast-paced ordering process. Labels should use uppercase styling with increased letter spacing to enhance the "luxury brand" feel.

## Layout & Spacing

The layout philosophy follows a **Fixed Grid** on desktop (12 columns) and a **Fluid Grid** on mobile. The system prioritizes "Spaciousness" to prevent the interface from feeling cluttered, mirroring the experience of a high-end restaurant menu.

A base-8 spacing scale governs all dimensions. Content cards are separated by generous gutters, and sections are defined by significant vertical padding (Large or XL units). Margins are kept wide to frame the content centrally, emphasizing the curated nature of the food offerings.

## Elevation & Depth

Hierarchy is established through **Tonal Layers** and **Glassmorphism**. Rather than traditional heavy shadows, the system uses light "Surface Container" tiers:

1.  **Level 0 (Background):** Pure Obsidian Black.
2.  **Level 1 (Cards/Panels):** Charcoal Gray with a 1px subtle border (#FFFFFF at 10% opacity).
3.  **Level 2 (Modals/Overlays):** Semi-transparent Charcoal with a backdrop blur (20px) to maintain context while focusing the user.

Shadows, when used, are "Ambient Shadows"—extremely diffused, with a 15% opacity black tint and a 30px blur radius, making elements appear to glow softly rather than cast a harsh shadow.

## Shapes

The shape language is **Rounded**, striking a balance between the organic nature of food and the precision of modern UI. 

Corner radii are used consistently to soften the high-contrast color palette. All interactive elements (buttons, inputs) use a standard 0.5rem radius. Larger containers, such as product cards and dish detail modals, utilize 1rem to 1.5rem radii to create a friendly, approachable container for the high-quality photography.

## Components

- **Buttons:** Primary buttons are solid "Electric Lime" with black text for maximum contrast. Secondary buttons are outlined with 1px white borders and white text. All buttons feature a subtle hover transition that increases the saturation of the green.
- **Cards:** Food cards feature full-bleed imagery at the top with a gradual black gradient overlay at the bottom to house the Noto Serif titles.
- **Inputs:** Text fields use a dark charcoal background with a 1px bottom border. Upon focus, the border transforms into a 2px Electric Lime line.
- **Chips:** Used for dietary tags (e.g., Vegan, Gluten-Free). These are small, pill-shaped elements with a 10% lime green fill and lime green text.
- **Ordering Flow:** Steps are indicated by a thin horizontal progress bar at the top of the screen, using the primary green to indicate completion.
- **Imagery:** Photography must be professional, shot with shallow depth of field and soft, directional lighting to emphasize texture and freshness.