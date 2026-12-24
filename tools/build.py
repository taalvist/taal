#!/usr/bin/env python3
"""
Taal Vista Hotel - static site builder.

Wraps each content fragment in src/pages/ with the shared <head>,
navigation and footer, then writes the finished HTML to the site root.

Fragments are written as if they live at the site root; for pages that
output into a subdirectory, relative href/src attributes are prefixed
with ../ automatically.

Usage:  python3 tools/build.py
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src", "pages")

SITE_NAME = "Taal Vista Hotel"
PHONE_LANDLINE = "+63 2 7917 8225"
PHONE_LANDLINE_HREF = "+6327917825"
PHONE_MOBILE = "+63 917 809 1254"
PHONE_MOBILE_HREF = "+639178091254"
EMAIL = "reservations@taalvista-hotels.com"
ADDRESS = "Kilometer 60, Aguinaldo Highway, Tagaytay City 4120, Philippines"
WHATSAPP = "https://wa.me/639178091254"
FACEBOOK = "https://facebook.com/taalvistahotel"
INSTAGRAM = "https://instagram.com/taalvistahotel"

# ------------------------------------------------------------------ nav data
ROOMS_LAKE = [
    ("Deluxe", "rooms/lake-deluxe.html"),
    ("Premier Queen", "rooms/lake-premier.html"),
    ("Two-Bedroom Deluxe Suite", "rooms/lake-two-bedroom-suite.html"),
    ("Batangas Suite", "rooms/batangas-suite.html"),
]
ROOMS_MOUNTAIN = [
    ("Superior", "rooms/mountain-superior.html"),
    ("Deluxe", "rooms/mountain-deluxe.html"),
    ("Ridge Room", "rooms/mountain-ridge-room.html"),
    ("Premier Room", "rooms/mountain-premier.html"),
    ("One-Bedroom Deluxe Suite", "rooms/one-bedroom-suite.html"),
    ("Taal Suite", "rooms/taal-suite.html"),
    ("Tagaytay Suite", "rooms/tagaytay-suite.html"),
]
DINING = [
    ("Veranda", "dining/veranda.html"),
    ("Tāza Fresh Table", "dining/taza.html"),
    ("Lobby Lounge", "dining/lobby-lounge.html"),
    ("Pasalubong", "dining/pasalubong.html"),
    ("Alta Ridge Bar", "dining/alta-ridge-bar.html"),
]
EVENTS = [
    ("Weddings", "events/weddings.html"),
    ("Meetings", "events/meetings.html"),
    ("Socials", "events/socials.html"),
]


def nav_html(active: str) -> str:
    def act(key):
        return " active" if active == key else ""

    lake_items = "".join(
        f'<li><a class="dropdown-item" href="{{P}}{u}">{n}</a></li>' for n, u in ROOMS_LAKE
    )
    mtn_items = "".join(
        f'<li><a class="dropdown-item" href="{{P}}{u}">{n}</a></li>' for n, u in ROOMS_MOUNTAIN
    )
    dining_items = "".join(
        f'<li><a class="dropdown-item" href="{{P}}{u}">{n}</a></li>' for n, u in DINING
    )
    events_items = "".join(
        f'<li><a class="dropdown-item" href="{{P}}{u}">{n}</a></li>' for n, u in EVENTS
    )

    return f"""
<!-- ======================= TOP UTILITY BAR ======================= -->
<div class="topbar">
  <div class="container d-flex justify-content-between align-items-center">
    <div class="topbar-left">
      <a href="tel:{PHONE_LANDLINE_HREF}" data-contact-href="tel:landline"><i class="bi bi-telephone"></i><span class="d-none d-sm-inline" data-contact="landline">{PHONE_LANDLINE}</span></a>
      <a href="mailto:{EMAIL}" data-contact-href="mailto:reservations_email"><i class="bi bi-envelope"></i><span class="d-none d-md-inline" data-contact="reservations_email">{EMAIL}</span></a>
    </div>
    <div class="topbar-right">
      <a href="{WHATSAPP}" target="_blank" rel="noopener" aria-label="WhatsApp" data-contact-href="whatsapp:whatsapp_number"><i class="bi bi-whatsapp"></i></a>
      <a href="{FACEBOOK}" target="_blank" rel="noopener" aria-label="Facebook" data-social="facebook_url"><i class="bi bi-facebook"></i></a>
      <a href="{INSTAGRAM}" target="_blank" rel="noopener" aria-label="Instagram" data-social="instagram_url"><i class="bi bi-instagram"></i></a>
      <a href="tel:{PHONE_MOBILE_HREF}" class="topbar-res" data-contact-href="tel:mobile_number"><i class="bi bi-headset"></i><span data-contact="mobile_number" data-contact-prefix="Reservations: ">Reservations: {PHONE_MOBILE}</span></a>
    </div>
  </div>
</div>

<!-- ======================= MAIN NAVIGATION ======================= -->
<nav class="navbar navbar-expand-lg site-nav" id="siteNav" aria-label="Main navigation">
  <div class="container">
    <a class="navbar-brand site-brand" href="{{P}}index.html" aria-label="Taal Vista Hotel - home">
      <span class="site-brand-mark">TV</span>
      <span class="site-brand-name">TAAL VISTA<span class="site-brand-sub">HOTEL · TAGAYTAY</span></span>
    </a>
    <button class="navbar-toggler site-toggler" type="button" data-bs-toggle="offcanvas"
            data-bs-target="#mobileMenu" aria-controls="mobileMenu" aria-label="Open menu">
      <span></span><span></span><span></span>
    </button>
    <div class="collapse navbar-collapse" id="navMenu">
      <ul class="navbar-nav ms-auto align-items-lg-center">
        <li class="nav-item"><a class="nav-link{act('index')}" href="{{P}}index.html">Overview</a></li>
        <li class="nav-item"><a class="nav-link{act('villa')}" href="{{P}}rooms/presidential-villa.html">Presidential Villa</a></li>
        <li class="nav-item dropdown">
          <a class="nav-link dropdown-toggle{act('rooms')}" href="{{P}}rooms.html" id="ddRooms" role="button"
             data-bs-toggle="dropdown" aria-expanded="false">Rooms</a>
          <ul class="dropdown-menu dropdown-menu-mega" aria-labelledby="ddRooms">
            <li><span class="dropdown-eyebrow">Lake Wing</span></li>
            {lake_items}
            <li><hr class="dropdown-divider"></li>
            <li><span class="dropdown-eyebrow">Mountain Wing</span></li>
            {mtn_items}
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item dropdown-item-all" href="{{P}}rooms.html">View All Rooms &amp; Suites</a></li>
          </ul>
        </li>
        <li class="nav-item dropdown">
          <a class="nav-link dropdown-toggle{act('dining')}" href="{{P}}dining.html" id="ddDining" role="button"
             data-bs-toggle="dropdown" aria-expanded="false">Dining</a>
          <ul class="dropdown-menu" aria-labelledby="ddDining">
            {dining_items}
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item dropdown-item-all" href="{{P}}dining.html">All Dining</a></li>
          </ul>
        </li>
        <li class="nav-item dropdown">
          <a class="nav-link dropdown-toggle{act('facilities')}" href="{{P}}facilities.html" id="ddFac" role="button"
             data-bs-toggle="dropdown" aria-expanded="false">Facilities</a>
          <ul class="dropdown-menu" aria-labelledby="ddFac">
            <li><a class="dropdown-item" href="{{P}}facilities/rain-spa.html">Rain, The Spa</a></li>
            <li><a class="dropdown-item" href="{{P}}facilities.html">All Facilities</a></li>
          </ul>
        </li>
        <li class="nav-item dropdown">
          <a class="nav-link dropdown-toggle{act('events')}" href="{{P}}events.html" id="ddEvents" role="button"
             data-bs-toggle="dropdown" aria-expanded="false">Events</a>
          <ul class="dropdown-menu" aria-labelledby="ddEvents">
            {events_items}
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item dropdown-item-all" href="{{P}}events.html">All Venues</a></li>
          </ul>
        </li>
        <li class="nav-item"><a class="nav-link{act('offers')}" href="{{P}}offers.html">Promos</a></li>
        <li class="nav-item"><a class="nav-link{act('gallery')}" href="{{P}}gallery.html">Gallery</a></li>
        <li class="nav-item dropdown">
          <a class="nav-link dropdown-toggle{act('press')}" href="{{P}}press.html" id="ddPress" role="button"
             data-bs-toggle="dropdown" aria-expanded="false">About</a>
          <ul class="dropdown-menu" aria-labelledby="ddPress">
            <li><a class="dropdown-item" href="{{P}}press.html">Our Story &amp; Press</a></li>
            <li><a class="dropdown-item" href="{{P}}press/sustainability.html">Sustainability</a></li>
          </ul>
        </li>
        <li class="nav-item"><a class="nav-link{act('contact')}" href="{{P}}contact.html">Contact</a></li>
        <li class="nav-item ms-lg-3"><a class="btn-book" href="{{P}}booking.html">Book Now</a></li>
      </ul>
    </div>
  </div>
</nav>

<!-- ======================= MOBILE OFF-CANVAS MENU ======================= -->
<div class="offcanvas offcanvas-end mobile-menu" tabindex="-1" id="mobileMenu" aria-labelledby="mobileMenuLabel">
  <div class="offcanvas-header">
    <span class="site-brand-name" id="mobileMenuLabel">TAAL VISTA<span class="site-brand-sub">HOTEL · TAGAYTAY</span></span>
    <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
  </div>
  <div class="offcanvas-body">
    <ul class="mobile-nav">
      <li><a href="{{P}}index.html">Overview</a></li>
      <li><a href="{{P}}rooms/presidential-villa.html">Presidential Villa</a></li>
      <li>
        <button class="mobile-nav-toggle" data-bs-toggle="collapse" data-bs-target="#mRooms" aria-expanded="false">Rooms <i class="bi bi-chevron-down"></i></button>
        <ul class="collapse mobile-sub" id="mRooms">
          <li class="mobile-sub-head">Lake Wing</li>
          {lake_items.replace('dropdown-item', 'mobile-sub-link')}
          <li class="mobile-sub-head">Mountain Wing</li>
          {mtn_items.replace('dropdown-item', 'mobile-sub-link')}
          <li><a class="mobile-sub-link" href="{{P}}rooms.html">All Rooms &amp; Suites</a></li>
        </ul>
      </li>
      <li>
        <button class="mobile-nav-toggle" data-bs-toggle="collapse" data-bs-target="#mDining" aria-expanded="false">Dining <i class="bi bi-chevron-down"></i></button>
        <ul class="collapse mobile-sub" id="mDining">
          {dining_items.replace('dropdown-item', 'mobile-sub-link')}
          <li><a class="mobile-sub-link" href="{{P}}dining.html">All Dining</a></li>
        </ul>
      </li>
      <li>
        <button class="mobile-nav-toggle" data-bs-toggle="collapse" data-bs-target="#mFac" aria-expanded="false">Facilities <i class="bi bi-chevron-down"></i></button>
        <ul class="collapse mobile-sub" id="mFac">
          <li><a class="mobile-sub-link" href="{{P}}facilities/rain-spa.html">Rain, The Spa</a></li>
          <li><a class="mobile-sub-link" href="{{P}}facilities.html">All Facilities</a></li>
        </ul>
      </li>
      <li>
        <button class="mobile-nav-toggle" data-bs-toggle="collapse" data-bs-target="#mEvents" aria-expanded="false">Events <i class="bi bi-chevron-down"></i></button>
        <ul class="collapse mobile-sub" id="mEvents">
          {events_items.replace('dropdown-item', 'mobile-sub-link')}
          <li><a class="mobile-sub-link" href="{{P}}events.html">All Venues</a></li>
        </ul>
      </li>
      <li><a href="{{P}}offers.html">Promos</a></li>
      <li><a href="{{P}}gallery.html">Gallery</a></li>
      <li>
        <button class="mobile-nav-toggle" data-bs-toggle="collapse" data-bs-target="#mAbout" aria-expanded="false">About <i class="bi bi-chevron-down"></i></button>
        <ul class="collapse mobile-sub" id="mAbout">
          <li><a class="mobile-sub-link" href="{{P}}press.html">Our Story &amp; Press</a></li>
          <li><a class="mobile-sub-link" href="{{P}}press/sustainability.html">Sustainability</a></li>
        </ul>
      </li>
      <li><a href="{{P}}contact.html">Contact</a></li>
    </ul>
    <a href="{{P}}booking.html" class="btn-book w-100 text-center mt-3">Book Now</a>
    <div class="mobile-menu-contact">
      <a href="tel:{PHONE_LANDLINE_HREF}" data-contact="landline" data-contact-href="tel:landline"><i class="bi bi-telephone"></i> {PHONE_LANDLINE}</a>
      <a href="tel:{PHONE_MOBILE_HREF}" data-contact="mobile_number" data-contact-href="tel:mobile_number"><i class="bi bi-headset"></i> {PHONE_MOBILE}</a>
      <a href="mailto:{EMAIL}" data-contact="reservations_email" data-contact-href="mailto:reservations_email"><i class="bi bi-envelope"></i> {EMAIL}</a>
    </div>
  </div>
</div>
"""


def footer_html() -> str:
    return f"""
<!-- ======================= FOOTER ======================= -->
<footer class="site-footer">
  <div class="container">
    <div class="row g-5 footer-top">
      <div class="col-lg-4">
        <div class="footer-brand">
          <span class="site-brand-mark">TV</span>
          <span class="site-brand-name">TAAL VISTA<span class="site-brand-sub">HOTEL · TAGAYTAY</span></span>
        </div>
        <p class="footer-intro">"A timeless retreat where the beauty of Taal Lake, the warmth of Filipino
        hospitality, and the grandeur of an 85-year legacy come together."</p>
        <ul class="footer-contact">
          <li><i class="bi bi-geo-alt"></i><span data-contact="address">{ADDRESS}</span></li>
          <li><i class="bi bi-telephone"></i><a href="tel:{PHONE_LANDLINE_HREF}" data-contact="landline" data-contact-href="tel:landline">{PHONE_LANDLINE}</a></li>
          <li><i class="bi bi-headset"></i><a href="tel:{PHONE_MOBILE_HREF}" data-contact="mobile_number" data-contact-suffix=" (Reservations)" data-contact-href="tel:mobile_number">{PHONE_MOBILE} (Reservations)</a></li>
          <li><i class="bi bi-whatsapp"></i><a href="{WHATSAPP}" target="_blank" rel="noopener" data-contact-href="whatsapp:whatsapp_number">WhatsApp</a></li>
          <li><i class="bi bi-envelope"></i><a href="mailto:{EMAIL}" data-contact="reservations_email" data-contact-href="mailto:reservations_email">{EMAIL}</a></li>
        </ul>
        <div class="footer-social">
          <a href="{FACEBOOK}" target="_blank" rel="noopener" aria-label="Facebook" data-social="facebook_url"><i class="bi bi-facebook"></i></a>
          <a href="{INSTAGRAM}" target="_blank" rel="noopener" aria-label="Instagram" data-social="instagram_url"><i class="bi bi-instagram"></i></a>
          <a href="{WHATSAPP}" target="_blank" rel="noopener" aria-label="WhatsApp" data-contact-href="whatsapp:whatsapp_number"><i class="bi bi-whatsapp"></i></a>
          <a href="#" target="_blank" rel="noopener" aria-label="YouTube" data-social="youtube_url" style="display:none"><i class="bi bi-youtube"></i></a>
          <a href="#" target="_blank" rel="noopener" aria-label="X" data-social="twitter_url" style="display:none"><i class="bi bi-twitter-x"></i></a>
          <a href="#" target="_blank" rel="noopener" aria-label="Tripadvisor" data-social="tripadvisor_url" style="display:none"><i class="bi bi-map"></i></a>
        </div>
      </div>
      <div class="col-lg-2 col-md-4 col-6">
        <h6 class="footer-heading">Quick Links</h6>
        <ul class="footer-links">
          <li><a href="{{P}}index.html">Overview</a></li>
          <li><a href="{{P}}rooms.html">Rooms</a></li>
          <li><a href="{{P}}dining.html">Dining</a></li>
          <li><a href="{{P}}facilities.html">Facilities</a></li>
          <li><a href="{{P}}events.html">Events</a></li>
          <li><a href="{{P}}gallery.html">Gallery</a></li>
          <li><a href="{{P}}offers.html">Promos</a></li>
          <li><a href="{{P}}press.html">Press</a></li>
          <li><a href="{{P}}contact.html">Contact</a></li>
        </ul>
      </div>
      <div class="col-lg-3 col-md-4 col-6">
        <h6 class="footer-heading">Accommodations</h6>
        <ul class="footer-links">
          <li><a href="{{P}}rooms/presidential-villa.html">Presidential Villa</a></li>
          <li><a href="{{P}}rooms/lake-deluxe.html">Lake Wing Deluxe</a></li>
          <li><a href="{{P}}rooms/batangas-suite.html">Batangas Suite</a></li>
          <li><a href="{{P}}rooms/tagaytay-suite.html">Tagaytay Suite</a></li>
          <li><a href="{{P}}rooms/taal-suite.html">Taal Suite</a></li>
          <li><a href="{{P}}rooms/one-bedroom-suite.html">One-Bedroom Suite</a></li>
          <li><a href="{{P}}rooms.html">All Rooms</a></li>
        </ul>
      </div>
      <div class="col-lg-3 col-md-4">
        <h6 class="footer-heading">Events &amp; Dining</h6>
        <ul class="footer-links">
          <li><a href="{{P}}events/weddings.html">Weddings</a></li>
          <li><a href="{{P}}events/meetings.html">Meetings</a></li>
          <li><a href="{{P}}events/socials.html">Social Events</a></li>
          <li><a href="{{P}}dining/veranda.html">Veranda</a></li>
          <li><a href="{{P}}dining/taza.html">Tāza Fresh Table</a></li>
          <li><a href="{{P}}facilities/rain-spa.html">Rain, The Spa</a></li>
        </ul>
        <h6 class="footer-heading mt-4">Stay Updated</h6>
        <p class="footer-news-text">Be the first to know about our latest promos, events, and exclusive offers.</p>
        <form class="newsletter-form" novalidate>
          <div class="input-group">
            <input type="email" class="form-control" placeholder="Your email address" aria-label="Email address" required>
            <button class="btn btn-gold" type="submit">Subscribe</button>
          </div>
        </form>
      </div>
    </div>
  </div>
  <div class="footer-bottom">
    <div class="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-2">
      <p class="footer-copy">&copy; 2024 Taal Vista Hotel. All Rights Reserved.</p>
      <div class="footer-legal">
        <a href="{{P}}terms.html">Terms &amp; Conditions</a>
        <a href="{{P}}privacy.html">Privacy Policy</a>
        <a href="{{P}}contact.html">Careers</a>
      </div>
    </div>
  </div>
</footer>
<button class="back-to-top" id="backToTop" aria-label="Back to top"><i class="bi bi-chevron-up"></i></button>
"""


def head_html(title: str, desc: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:type" content="website">
  <link rel="icon" type="image/svg+xml" href="{{P}}assets/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Raleway:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
  <link rel="stylesheet" href="{{P}}assets/css/style.css">
  <link rel="stylesheet" href="{{P}}assets/css/responsive.css">
</head>
<body>
"""


# pages: (fragment path relative to src/pages, output path, title, meta description, nav key, extra js file)
PAGES = [
    ("index.html", "index.html",
     "Taal Vista Hotel Tagaytay | A Timeless Retreat Overlooking Taal Lake",
     "Taal Vista Hotel is a timeless retreat overlooking the majestic Taal Lake and Volcano. Since 1939, where every stay becomes a cherished memory.", "index", None),
    ("booking.html", "booking.html",
     "Book a Room - Taal Vista Hotel Tagaytay",
     "Book your stay at Taal Vista Hotel Tagaytay. Best rate guarantee when you book direct. Choose from rooms, suites, and exclusive packages.", "booking", "booking.js"),
    ("rooms.html", "rooms.html",
     "Rooms & Suites - Taal Vista Hotel Tagaytay",
     "Choose from elegant rooms and suites across our Lake Wing and Mountain Wing at Taal Vista Hotel Tagaytay.", "rooms", None),
    ("dining.html", "dining.html",
     "Dining - Taal Vista Hotel Tagaytay",
     "From à la carte to buffet dining, discover the restaurants and bars of Taal Vista Hotel Tagaytay.", "dining", None),
    ("facilities.html", "facilities.html",
     "Facilities & Amenities - Taal Vista Hotel Tagaytay",
     "Swimming pool, fitness center, Rain The Spa, kids' corner and more - discover the facilities at Taal Vista Hotel.", "facilities", None),
    ("events.html", "events.html",
     "Events & Venues - Taal Vista Hotel Tagaytay",
     "Weddings, meetings and social celebrations at Taal Vista Hotel Tagaytay - ballrooms and function rooms overlooking Taal Lake.", "events", None),
    ("offers.html", "offers.html",
     "Promos & Offers - Taal Vista Hotel Tagaytay",
     "Exclusive packages and promotional offers for accommodations, dining and events at Taal Vista Hotel.", "offers", None),
    ("gallery.html", "gallery.html",
     "Gallery - Taal Vista Hotel Tagaytay",
     "A visual journey through Taal Vista Hotel - rooms, dining, amenities, events and the iconic Tudor facade.", "gallery", None),
    ("press.html", "press.html",
     "About & Press - Taal Vista Hotel Tagaytay",
     "85 years of heritage. Discover the story of Taal Vista Hotel, an icon of Philippine tourism since 1939.", "press", None),
    ("contact.html", "contact.html",
     "Contact Us - Taal Vista Hotel Tagaytay",
     "Get in touch with Taal Vista Hotel Tagaytay - reservations, events and general inquiries.", "contact", None),
    ("terms.html", "terms.html",
     "Terms & Conditions - Taal Vista Hotel",
     "Terms and conditions for reservations and stays at Taal Vista Hotel Tagaytay.", None, None),
    ("privacy.html", "privacy.html",
     "Privacy Policy - Taal Vista Hotel",
     "How Taal Vista Hotel collects, uses and protects your personal information.", None, None),
]

ROOM_PAGES = [
    ("presidential-villa", "Presidential Villa",
     "The Presidential Villa at Taal Vista Hotel - the new address of luxury in Tagaytay City.", "villa"),
    ("lake-deluxe", "Deluxe Room | Lake Wing",
     "Newly renovated Lake Wing Deluxe Room at Taal Vista Hotel - king, twin or queen beds.", "rooms"),
    ("lake-premier", "Premier Queen Room | Lake Wing",
     "Premier Queen Room with two queen beds and private balcony overlooking Taal Volcano.", "rooms"),
    ("lake-two-bedroom-suite", "Two-Bedroom Deluxe Suite | Lake Wing",
     "Two-Bedroom Deluxe Suite at Taal Vista Hotel - ideal for families and small groups.", "rooms"),
    ("batangas-suite", "Batangas Suite | Lake Wing",
     "84 sqm Batangas Suite with bathtub and balcony overlooking Taal Volcano.", "rooms"),
    ("mountain-superior", "Superior Room | Mountain Wing",
     "Mountain Wing Superior Room with king or twin beds and garden views.", "rooms"),
    ("mountain-deluxe", "Deluxe Room | Mountain Wing",
     "Mountain Wing Deluxe Room with ridge views and rain shower bathroom.", "rooms"),
    ("mountain-ridge-room", "Ridge Room | Mountain Wing",
     "Ridge Room - the only Mountain Wing room type with a private balcony.", "rooms"),
    ("mountain-premier", "Premier Room | Mountain Wing",
     "Mountain Wing Premier Room with queen bed and mini living area near the pool.", "rooms"),
    ("one-bedroom-suite", "One-Bedroom Deluxe Suite | Mountain Wing",
     "One-Bedroom Deluxe Suite with spacious living room and Nespresso machine.", "rooms"),
    ("taal-suite", "Taal Suite | Mountain Wing",
     "Taal Suite with floor-to-ceiling glass windows facing Taal Lake and Volcano.", "rooms"),
    ("tagaytay-suite", "Tagaytay Suite | Mountain Wing",
     "196 sqm Tagaytay Suite with panoramic views, dining area and pantry.", "rooms"),
]
for slug, title, desc, nav in ROOM_PAGES:
    PAGES.append((f"rooms/{slug}.html", f"rooms/{slug}.html",
                  f"{title} - Taal Vista Hotel", desc, nav, None))

DINING_PAGES = [
    ("veranda", "Veranda Restaurant",
     "Veranda at Taal Vista Hotel - international and local cuisine, buffet, cultural performances."),
    ("taza", "Tāza Fresh Table",
     "Tāza Fresh Table - sustainable, natural and garden-fresh cuisine at Taal Vista Hotel."),
    ("lobby-lounge", "Lobby Lounge",
     "Lobby Lounge at Taal Vista Hotel - classic lounge beneath the Tudor rooftop with piano nights."),
    ("pasalubong", "Pasalubong",
     "Pasalubong pastry shop at Taal Vista Hotel - Pan de Coco, Ensaymadas and local delicacies."),
    ("alta-ridge-bar", "Alta Ridge Bar",
     "Alta Ridge Bar - dine and unwind with grilled favourites and handcrafted drinks."),
]
for slug, title, desc in DINING_PAGES:
    PAGES.append((f"dining/{slug}.html", f"dining/{slug}.html",
                  f"{title} - Taal Vista Hotel", desc, "dining", None))

PAGES += [
    ("facilities/rain-spa.html", "facilities/rain-spa.html",
     "Rain, The Spa - Taal Vista Hotel Tagaytay",
     "Rain, The Spa at Taal Vista Hotel - a serene wellness escape in the Mountain Wing.", "facilities", None),
    ("events/weddings.html", "events/weddings.html",
     "Weddings - Taal Vista Hotel Tagaytay",
     "Create your dream wedding surrounded by the breathtaking beauty of Taal Lake.", "events", None),
    ("events/meetings.html", "events/meetings.html",
     "Meetings & Conferences - Taal Vista Hotel Tagaytay",
     "State-of-the-art meeting facilities - 2 ballrooms and 12+ function rooms.", "events", None),
    ("events/socials.html", "events/socials.html",
     "Social Events - Taal Vista Hotel Tagaytay",
     "Birthdays, debuts, proms and reunions - unforgettable celebrations at Taal Vista Hotel.", "events", None),
    ("press/sustainability.html", "press/sustainability.html",
     "Sustainability - Taal Vista Hotel Tagaytay",
     "Our commitment to environmental stewardship and community support.", "press", None),
]

ATTR_RE = re.compile(r'((?:href|src|data-local-src)=")((?!https?:|mailto:|tel:|#|javascript:|data:|/|\.\./)[^"]*")')
URL_RE = re.compile(r"(url\(')((?!https?:|data:|/|\.\./)[^']*)('\))")


def prefix_body(html: str, depth: int) -> str:
    """Rewrite root-relative href/src/url() in a fragment for a page `depth` dirs deep."""
    if depth == 0:
        return html
    prefix = "../" * depth
    html = ATTR_RE.sub(lambda m: m.group(1) + prefix + m.group(2), html)
    html = URL_RE.sub(lambda m: m.group(1) + prefix + m.group(2) + m.group(3), html)
    return html


def build() -> int:
    count = 0
    for frag, out, title, desc, nav, extra_js in PAGES:
        frag_path = os.path.join(SRC, frag)
        if not os.path.exists(frag_path):
            print(f"  MISSING FRAGMENT: {frag}", file=sys.stderr)
            continue
        body = open(frag_path, encoding="utf-8").read()
        depth = out.count("/")
        p = "../" * depth
        body = prefix_body(body, depth)

        nav_block = nav_html(nav).replace("{P}", p)
        foot_block = footer_html().replace("{P}", p)
        head_block = head_html(title, desc).replace("{P}", p)

        extra = f'  <script src="{p}assets/js/{extra_js}"></script>\n' if extra_js else ""
        html = (
            head_block
            + nav_block
            + "\n<main id=\"main\">\n"
            + body
            + "\n</main>\n"
            + foot_block
            + '  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>\n'
            + f'  <script src="{p}assets/js/main.js"></script>\n'
            + extra
            + "</body>\n</html>\n"
        )

        out_path = os.path.join(ROOT, out)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as fh:
            fh.write(html)
        count += 1
        print(f"  built {out}")
    print(f"Built {count} pages.")
    return 0


if __name__ == "__main__":
    sys.exit(build())
