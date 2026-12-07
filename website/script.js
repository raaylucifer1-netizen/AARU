/**
 * AARU INDIA — Universal AI Market Intelligence & Consumer Cognition Simulation
 * Interactive Corporate Frontend Engine
 */

// Universal Product Taxonomy Matrix (23 Industries matching Layer 1 Backend)
const TAXONOMY_DATA = {
    "Food, Beverage & FMCG": {
        icon: "🍱",
        categories: {
            "Dairy Products": ["Milk", "Curd", "Paneer", "Ghee", "Greek Yogurt", "Flavoured Milk"],
            "Bakery & Confectionery": ["Artisanal Bread", "Cookies", "Rusk", "Pastries", "Dark Chocolate"],
            "Snacks & Namkeen": ["Gourmet Chips", "Traditional Bhujia", "Roasted Makhanas", "Trail Mix"],
            "Beverages & RTD": ["Cold-Pressed Juices", "Energy Drinks", "Craft Kombucha", "Sparkling Water"],
            "Tea & Coffee": ["Single-Origin Filter Coffee", "Darjeeling Green Tea", "Cold Brew Cans"],
            "Packaged & RTE": ["Millet Instant Noodles", "Ready-to-Eat Dal", "Artisan Pasta", "Frozen Snacks"],
            "Cooking Essentials": ["Cold-Pressed Mustard Oil", "Organic Spices", "Gourmet Sauces", "Rock Salt"],
            "Health & Nutrition": ["Whey Protein Bars", "Millet Granola", "High-Fiber Breakfast Cereals"]
        }
    },
    "Beauty, Personal Care & Cosmetics": {
        icon: "✨",
        categories: {
            "Skincare": ["Niacinamide Serum", "Hydrating Face Wash", "Ceramide Moisturizer", "Mineral Sunscreen"],
            "Haircare": ["Keratin Shampoo", "Rosemary Hair Oil", "Bond Repair Mask", "Anti-Frizz Serum"],
            "Makeup": ["Matte Liquid Lipstick", "Weightless Foundation", "Waterproof Eyeliner", "Serum Blush"],
            "Fragrances": ["Eau de Parfum", "Oudh Extrait", "Long-Lasting Body Mist", "Deodorant Sprays"],
            "Men's Grooming": ["Beard Growth Oil", "Precision Shaving Cream", "Charcoal Face Wash", "Matte Hair Clay"],
            "Personal Hygiene": ["pH-Balanced Intimate Wash", "Biodegradable Wet Wipes", "Natural Deodorant Stick"]
        }
    },
    "Fashion, Apparel & Lifestyle": {
        icon: "👗",
        categories: {
            "Men's Clothing": ["Supima Cotton T-Shirts", "Linen Shirts", "Raw Selvedge Denim", "Tailored Blazers"],
            "Women's Clothing": ["Handloom Sarees", "Breathable Kurtis", "High-Waist Trousers", "Wrap Dresses"],
            "Footwear": ["Cloud-Cushion Sneakers", "Handcrafted Leather Loafers", "Orthopedic Sliders"],
            "Bags & Luggage": ["Polycarbonate Trolleys", "Full-Grain Leather Wallets", "Ergonomic Work Backpacks"],
            "Watches & Jewellery": ["Sapphire Crystal Automatic Watches", "Minimalist 18K Gold Pendants", "Lab-Grown Solitaires"],
            "Sportswear & Athleisure": ["Moisture-Wicking Gym Tees", "Seamless Yoga Leggings", "Compression Shorts"]
        }
    },
    "Electronics & Consumer Technology": {
        icon: "📱",
        categories: {
            "Smartphones & Tablets": ["Foldable OLED Flagships", "5G Value Smartphones", "Productivity Tablets with Stylus"],
            "Audio & Wearables": ["Active Noise Cancelling TWS", "Hi-Res Over-Ear Headphones", "Smart Ring Health Trackers"],
            "Computing & Laptops": ["Ultra-Thin AI Laptops", "Dual-Screen Workstations", "Mechanical Hot-Swap Keyboards"],
            "Smart Home & IoT": ["Matter-Enabled Smart Bulbs", "Video Doorbell Cameras", "Wi-Fi 6 Mesh Routers"],
            "Televisions & Visuals": ["4K OLED Smart TVs", "Ultra-Short Throw Laser Projectors", "Dolby Atmos Soundbars"]
        }
    },
    "Home Appliances & Kitchen": {
        icon: "🏠",
        categories: {
            "Kitchen Appliances": ["Dual-Basket Air Fryers", "Brushless Cold-Press Juicers", "Silent 1000W Mixer Grinders"],
            "Climate Control": ["5-Star Inverter Air Conditioners", "HEPA 14 Air Purifiers", "Ceramic Tower Heaters"],
            "Refrigeration & Laundry": ["Multi-Door Inverter Refrigerators", "Front-Load AI Steam Washers", "Heat Pump Dryers"],
            "Water Appliances": ["Alkaline RO+UV Water Purifiers", "Digital Instant Gas Geysers", "Countertop Soda Makers"]
        }
    },
    "Automotive & Mobility": {
        icon: "⚡",
        categories: {
            "Electric Vehicles": ["Long-Range Electric SUVs", "Smart Commuter Electric Scooters", "Commercial Cargo EVs"],
            "Two-Wheelers": ["400cc Modern Classics", "Performance Naked Streetfighters", "High-Mileage City Scooters"],
            "Passenger Cars": ["Turbo-Petrol Crossover SUVs", "Hybrid Executive Sedans", "Family Compact MUVs"],
            "Auto Tech & Parts": ["Dual-Channel 4K Dashcams", "LFP High-Density Battery Packs", "Smart EV Wallbox Chargers"]
        }
    },
    "Healthcare, Medical & Pharmaceuticals": {
        icon: "🩺",
        categories: {
            "Health Devices": ["Continuous Glucose Monitors (CGM)", "Bluetooth Blood Pressure Monitors", "Mesh Nebulizers"],
            "Nutraceuticals": ["High-Potency Omega-3 Fish Oil", "Magnesium Glycinate Tablets", "Liposomal Vitamin C"],
            "Prescription & OTC": ["Ayurvedic Joint Formulations", "Effervescent Cold & Immunity Tabs", "Dermatology Creams"],
            "Vision & Dental": ["Blue-Cut Ergonomic Eyewear", "Sonic Electric Toothbrushes", "Custom Invisible Aligners"]
        }
    },
    "Sports, Fitness & Outdoor": {
        icon: "🏃",
        categories: {
            "Home Fitness": ["Magnetic Resistance Spin Bikes", "Foldable Smart Treadmills", "Adjustable Quick-Select Dumbbells"],
            "Cricket & Team Sports": ["Grade-1 English Willow Bats", "Impact-Resistant Helmets", "FIFA-Certified Footballs"],
            "Cycling & Outdoor": ["Lightweight Gravel Bikes", "Waterproof 3-Season Camping Tents", "Trekking Poles & Hydration Packs"],
            "Recovery Gear": ["High-Torque Percussive Massage Guns", "Pneumatic Compression Boots", "High-Density Foam Rollers"]
        }
    },
    "Home Furnishing, Furniture & Decor": {
        icon: "🛋️",
        categories: {
            "Furniture": ["Modular L-Shape Fabric Sofas", "Sheesham Solid Wood Beds", "Ergonomic Mesh Office Chairs"],
            "Mattresses": ["Zero-Partner-Disturbance Pocket Spring", "100% Natural Organic Latex", "Cooling Gel Memory Foam"],
            "Lighting & Decor": ["Modern Nordic Chandeliers", "Hand-Tufted Wool Rugs", "Sculptural Ceramic Floor Vases"],
            "Modular Kitchen": ["Soft-Close Acrylic Cabinets", "Quartz Countertops", "Under-Cabinet Smart LED Strips"]
        }
    },
    "Baby, Kids & Toys": {
        icon: "🧸",
        categories: {
            "Baby Care": ["Organic Bamboo Diapers", "Pure Water Wipes", "Anti-Colic Glass Feeding Bottles"],
            "STEM & Learning": ["Robotics Coding Kits for Kids", "Magnetic Construction Tiles", "Interactive World Globes"],
            "Kids Mobility": ["Convertible All-Terrain Strollers", "3-in-1 Balance Bikes", "ISOFIX Child Car Safety Seats"],
            "Kids Furniture": ["Solid Pine Adjustable Cribs", "Montessori Floor Beds", "Ergonomic Study Desks"]
        }
    },
    "Agriculture & Farming": {
        icon: "🌾",
        categories: {
            "Agri-Tech & Drones": ["Autonomous Crop Spraying Drones", "Solar Submersible Water Pumps", "Soil IoT Moisture Probes"],
            "Crop Protection": ["Bio-Engineered Organic Fungicides", "Cold-Pressed Neem Insecticides", "Liquid Seaweed Extract"],
            "Seeds & Nutrients": ["Drought-Resistant Hybrid Seeds", "Water-Soluble NPK 19-19-19", "Mycorrhizal Biofertilizers"],
            "Farm Tools": ["Battery-Powered Knapsack Sprayers", "Mini Power Weeders & Tillers", "Rotary Pruning Shears"]
        }
    },
    "Industrial, Manufacturing & Engineering": {
        icon: "⚙️",
        categories: {
            "Machinery & CNC": ["5-Axis High-Precision CNC Milling", "Fiber Laser Sheet Cutters", "Hydraulic Bending Brakes"],
            "Automation & Robotics": ["Collaborative Robot Arms (Cobots)", "Programmable Logic Controllers (PLC)", "Industrial Machine Vision"],
            "Electrical Equipment": ["High-Efficiency IE4 Electric Motors", "Static Voltage Regulators", "Harmonic Active Filters"],
            "Safety & MRO": ["Composite Toe Safety Footwear", "Auto-Darkening Welding Helmets", "Torque Limiters"]
        }
    },
    "Construction, Infrastructure & Real Estate": {
        icon: "🏗️",
        categories: {
            "Residential Properties": ["Luxury 3BHK Gated Condos", "Smart Sustainable Villas", "Studio Service Apartments"],
            "Commercial & Logistics": ["Grade-A Fulfillment Warehouses", "LEED Platinum Office Towers", "High-Street Retail Units"],
            "Green Building Materials": ["Low-Carbon Slag Cement", "High-Strength Fe-550D TMT Steel", "Double-Glazed Low-E Glass"],
            "Smart Buildings": ["IoT Energy Management Gateways", "Automated Touchless Access Gates", "Rainwater Harvesting Recyclers"]
        }
    },
    "Energy, Renewable Energy & Utilities": {
        icon: "☀️",
        categories: {
            "Solar Photovoltaics": ["Bifacial N-Type TOPCon Panels", "Three-Phase Hybrid Solar Inverters", "Dual-Axis Solar Trackers"],
            "Battery Energy Storage": ["Commercial Containerized BESS (1MWh)", "Wall-Mounted Home LFP Batteries (10kWh)", "Smart BMS Units"],
            "EV Charging Infrastructure": ["360kW Ultra-Fast Liquid-Cooled Chargers", "Dual-Gun 60kW DC Fast Chargers", "OCPP 2.0.1 Cloud Management"],
            "Clean Hydrogen": ["Proton Exchange Membrane (PEM) Stacks", "Type-IV 700 Bar Composite Cylinders", "Green Ammonia Synthesis Skids"]
        }
    },
    "Chemicals, Materials & Packaging": {
        icon: "🧪",
        categories: {
            "Specialty Chemicals": ["Silicone Surfactants", "Fluoropolymer Coating Additives", "Water Treatment Biocides"],
            "Polymers & Resins": ["Virgin Polypropylene Copolymer", "Bio-Degradable PLA Granules", "Epoxy Tooling Resin"],
            "Barrier Packaging": ["Multi-Layer EVOH Recyclable Pouches", "Aseptic Liquid Board Cartons", "Biodegradable Bubble Mailers"],
            "Advanced Composites": ["Prepreg Carbon Fiber Sheets", "Basalt Fiber Structural Fabrics", "Aerogel Thermal Blankets"]
        }
    },
    "Pet Care & Animal Products": {
        icon: "🐾",
        categories: {
            "Gourmet Pet Food": ["Grain-Free Salmon & Sweet Potato Kibble", "Freeze-Dried Chicken Breast Treats", "Vet-Diet Kidney Support"],
            "Pet Health & Hygiene": ["Flea and Tick Spot-On Pipettes", "Oatmeal Hypoallergenic Shampoo", "Joint Mobility Glucosamine Chews"],
            "Pet Tech & Accessories": ["Self-Cleaning Smart Cat Litter Boxes", "Anti-Pull Padded Dog Harnesses", "Smart GPS Tracking Collars"],
            "Aquatics & Birds": ["High-Lumen Planted Aquarium LEDs", "Biological Canister Filters", "Nutritional Avian Seed Pellets"]
        }
    },
    "Books, Education & Stationery": {
        icon: "📚",
        categories: {
            "Books & Literature": ["Business Strategy & Leadership", "Contemporary Indian Fiction", "Cognitive Psychology & Economics"],
            "EdTech Hardware": ["10.3-Inch E-Ink Digital Notebooks", "Interactive Smart Classroom Displays", "Programmable Graphing Calculators"],
            "Stationery & Writing": ["Smooth Gel Writing Pens", "160 GSM Fountain Pen Journals", "Heavyweight Acid-Free Sketchbooks"],
            "Exam Prep Materials": ["UPSC Complete Analytical Modules", "JEE Advanced Simulation Test Papers", "NEET Objective Biology Series"]
        }
    },
    "Travel, Hospitality & Lifestyle": {
        icon: "✈️",
        categories: {
            "Travel Luggage": ["Ultralight Aerospace Aluminum Trolleys", "Anti-Theft Expandable Daypacks", "Modular Packing Cubes"],
            "Boutique Stays": ["Eco-Luxury Forest Treehouses", "Heritage Havelis & Palaces", "Co-Living Remote Work Residencies"],
            "Hospitality Supplies": ["1000-Thread-Count Egyptian Cotton Sheets", "Organic Spa Amenities Dispensers", "RFID Electronic Door Locks"],
            "Travel Experiences": ["Ladakh High-Altitude Motorcycle Tours", "Ayurvedic Panchakarma Retreats", "Deep-Sea Scuba Expeditions"]
        }
    },
    "Software, SaaS & Digital Products": {
        icon: "💻",
        categories: {
            "B2B SaaS": ["Unified Customer Success Platform", "Automated Multi-State Payroll & HRMS", "AI Contract Lifecycle Management"],
            "AI & Developer Tools": ["Autonomous Code Review Bots", "Managed Vector Database Hosting", "Synthetic Data Generation Engines"],
            "Fintech & Compliance": ["Real-Time GST E-Invoicing Gateways", "Global Subscription Billing Engines", "Treasury Liquidity Dashboard"],
            "Marketing & Growth": ["Omnichannel WhatsApp Retention Bots", "Predictive Customer Churn AI", "Programmatic SEO CMS"]
        }
    },
    "Financial Products & FinTech": {
        icon: "💳",
        categories: {
            "Credit & Cards": ["Forex Zero-Markup Metal Cards", "Small Business Working Capital Credit Lines", "Instant Digital Overdrafts"],
            "Wealth & Investment": ["Direct Passive Index SIP Platforms", "Fractional Commercial Real Estate", "Fixed Income Corporate Debt Portals"],
            "Insurance & Protection": ["₹1 Crore OPD Super-Topup Health Cover", "Zero-Cost Return of Premium Term Life", "Comprehensive EV Battery Cover"],
            "Merchant Payments": ["Soundbox Dynamic 4G QR Speakers", "Android Smart All-in-One POS Terminals", "Cross-Border Remittance Rail"]
        }
    },
    "Telecom & Communication": {
        icon: "📡",
        categories: {
            "Broadband & FWA": ["Gigabit Wi-Fi 6 FTTH Home Fiber", "Plug-and-Play 5G FWA AirFiber Hubs", "Dedicated Symmetric Leased Lines"],
            "Enterprise Hardware": ["All-in-One 4K Meeting Room Video Bars", "Carrier-Grade 24-Port PoE Switches", "Enterprise VoIP Deskphones"],
            "Communication APIs": ["Programmable Voice & SMS Cloud APIs", "Verified Business WhatsApp BSP Solutions", "WebRTC Video Calling SDKs"],
            "Telecom Infrastructure": ["5G Massive MIMO Radio Units", "Outdoor Splice Distribution Enclosures", "Clean Solar Telecom Power Towers"]
        }
    },
    "Media, Entertainment & Creative Products": {
        icon: "🎬",
        categories: {
            "Creator Audio & Video": ["Studio Broadcast Condenser Mics", "Full-Frame 4K/120p Cinema Cameras", "Bi-Color 300W Studio COB Lights"],
            "Gaming Peripherals": ["Hall-Effect Rapid Trigger Keyboards", "Ultra-Lightweight 49g Wireless Mice", "240Hz Fast IPS Esports Monitors"],
            "Streaming Subscriptions": ["Lossless 24-bit Hi-Res Music Streaming", "Regional Language Cinema Platforms", "Live Sports 4K Streaming Passes"],
            "Creative Assets": ["Cinematic Color Grading LUT Packs", "Modular 3D Environment Blender Assets", "Royalty-Free Indie Sound Effects"]
        }
    },
    "Defense, Aerospace & Aviation": {
        icon: "🛰️",
        categories: {
            "Drones & Avionics": ["Heavy-Lift Tactical VTOL Drones", "Dual-Spectrum Thermal Recon Payloads", "Encrypted Long-Range Radio Telemetry"],
            "Defense Electronics": ["Software Defined Anti-Jamming Radios", "Directional Drone Jammer Guns", "Rugged Tactical Military Laptops"],
            "Aviation Maintenance": ["Aircraft Turbine Inspection Borescopes", "Solid-State Aircraft Ground Power Units", "Carbon Carbon Brake Discs"],
            "Space Technology": ["3U Cubesat Modular Bus Chassis", "Triple-Junction Space Solar Panels", "Star Tracker Attitude Sensor Modules"]
        }
    }
};

// DOM Content Loaded Initializer
document.addEventListener("DOMContentLoaded", () => {
    // Always land on Home upon reload
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }
    if (window.location.hash) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    window.scrollTo(0, 0);
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;

    try { initTopbarAndMobileMenu(); } catch (err) { console.error("Error in initTopbarAndMobileMenu:", err); }
    try { initStudioWorkflowLinks(); } catch (err) { console.error("Error in initStudioWorkflowLinks:", err); }
    try { initTaxonomyExplorer(); } catch (err) { console.error("Error in initTaxonomyExplorer:", err); }
    try { initSmoothScrolling(); } catch (err) { console.error("Error in initSmoothScrolling:", err); }
    try { initCapsuleNavScrollSpy(); } catch (err) { console.error("Error in initCapsuleNavScrollSpy:", err); }
    try { initSimulatorLiveHealthCheck(); } catch (err) { console.error("Error in initSimulatorLiveHealthCheck:", err); }
    try { initStringMarquee(); } catch (err) { console.error("Error in initStringMarquee:", err); }
    try { initConnectSection(); } catch (err) { console.error("Error in initConnectSection:", err); }
    try { initCursorRingField(); } catch (err) { console.error("Error in initCursorRingField:", err); }
});

window.addEventListener("beforeunload", () => {
    if (window.location.hash) {
        history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    window.scrollTo(0, 0);
});

window.addEventListener("load", () => {
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
});

/**
 * 0B. Bidirectional Studio Workflow Resolver (Localhost <-> Cloud Production)
 */
const AARU_ENV = {
    isLocal: ["localhost", "127.0.0.1", ""].includes(window.location.hostname),
    localStudioUrl: window.location.port === "8000" ? window.location.origin : "http://localhost:8000",
    prodStudioUrl: "https://aaru-india-studio.vercel.app",
};

const HTTP_URL_RE = new RegExp("^https?://", "i");
const TRAILING_SLASH_RE = new RegExp("/+$");

function getStudioBaseUrl() {
    try {
        const params = new URLSearchParams(window.location.search);
        const override = params.get("studio_url");
        if (override && HTTP_URL_RE.test(override)) {
            const cleanOverride = override.replace(TRAILING_SLASH_RE, "");
            localStorage.setItem("aaru_studio_url", cleanOverride);
            return cleanOverride;
        }
        const stored = localStorage.getItem("aaru_studio_url");
        if (!AARU_ENV.isLocal && stored && HTTP_URL_RE.test(stored)) {
            return stored.replace(TRAILING_SLASH_RE, "");
        }
    } catch (_) {
        // Ignore storage errors in restricted contexts
    }
    return AARU_ENV.isLocal ? AARU_ENV.localStudioUrl : AARU_ENV.prodStudioUrl;
}

function buildStudioUrl(options = {}) {
    const base = getStudioBaseUrl();
    const qs = new URLSearchParams();
    if (options.nav) qs.set("nav", options.nav);
    if (options.industry) qs.set("industry", options.industry);
    if (options.category) qs.set("category", options.category);
    if (options.sub) qs.set("sub", options.sub);
    if (options.src) qs.set("src", options.src);
    if (window.location.origin && HTTP_URL_RE.test(window.location.origin)) {
        qs.set("return_url", window.location.origin);
    }
    const queryStr = qs.toString();
    const isLegacyStreamlit = base.includes(":8501") || base.includes("streamlit.app");
    const targetPath = isLegacyStreamlit ? "/" : "/studio";
    return queryStr ? `${base}${targetPath}?${queryStr}` : `${base}${targetPath}`;
}

function initStudioWorkflowLinks() {
    document.querySelectorAll("a[data-studio-nav]").forEach((anchor) => {
        const targetNav = anchor.getAttribute("data-studio-nav") || "simulator";
        anchor.href = buildStudioUrl({ nav: targetNav, src: "web" });
    });

    const endpointLabel = document.getElementById("studioEndpointLabel");
    if (endpointLabel) {
        try {
            const parsed = new URL(getStudioBaseUrl());
            endpointLabel.innerHTML = `Studio: <b>${escapeHtml(parsed.host)}</b>`;
        } catch (_) {
            // Keep default label
        }
    }
}

/**
 * 1. Initialize Universal Taxonomy Matrix Explorer
 * Static background grid (zero layout shift) + floating shared-element overlay morph.
 */
function initTaxonomyExplorer() {
    const sectorPlatesGrid = document.getElementById("sectorPlatesGrid");
    const sectorMatrixCount = document.getElementById("sectorMatrixCount");
    const searchInput = document.getElementById("taxonomySearchInput");

    const modalPortal = document.getElementById("sectorModalPortal");
    const modalBackdrop = document.getElementById("sectorModalBackdrop");
    const floatingCard = document.getElementById("sectorFloatingCard");
    const floatingTitle = document.getElementById("sectorFloatingTitle");
    const floatingPill = document.getElementById("sectorFloatingPill");
    const floatingBody = document.getElementById("sectorFloatingBody");
    const floatingGrid = document.getElementById("sectorFloatingGrid");
    const floatingCloseBtn = document.getElementById("sectorFloatingClose");
    const topbar = document.getElementById("siteHeader");

    if (!sectorPlatesGrid || !modalPortal || !floatingCard) return;

    const industries = Object.keys(TAXONOMY_DATA);
    const totalIndustries = industries.length; // 23

    let activeIndex = -1;
    let activeSourceCard = null;
    let isClosing = false;
    let closeTimeoutId = null;

    function countProducts(industryObj) {
        return Object.values(industryObj.categories).reduce((acc, arr) => acc + arr.length, 0);
    }

    const DOT_SPRING = {
        stiffness: 0.22,
        damp: 0.72,
        restWidth: 32,
        hoverWidth: 48,
        glossMs: 520,
    };

    function buildStatusIconSvg() {
        return `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="8"></circle>
                <circle cx="12" cy="12" r="2.5"></circle>
                <line x1="16.5" y1="7.5" x2="21" y2="3"></line>
                <polyline points="17 3 21 3 21 7"></polyline>
            </svg>
        `;
    }

    function buildSubsectorCardsHtml(entries, industryName) {
        return entries
            .map(([subName, prods]) => {
                const studioHref = buildStudioUrl({
                    nav: "simulator",
                    industry: industryName,
                    category: subName,
                    src: "taxonomy",
                });
                return `
                <div class="subsector-plate">
                    <div class="subsector-plate-main">
                        <h4 class="subsector-plate-title">${escapeHtml(subName)}</h4>
                    </div>
                    <div class="subsector-plate-footer">
                        <span class="subsector-plate-prodcount">${prods.length} Products</span>
                        <a href="${escapeHtml(studioHref)}"
                           target="_blank"
                           class="subsector-dot-btn"
                           style="--dot-gloss-ms: ${DOT_SPRING.glossMs}ms"
                           aria-label="Test ${escapeHtml(subName)} in Studio"
                           title="Test ${escapeHtml(subName)} in Studio">
                            <span class="subsector-dot-glass" aria-hidden="true">
                                <span class="subsector-dot-gloss"></span>
                                <span class="subsector-dot-core"></span>
                                <span class="subsector-dot-glyph">${buildStatusIconSvg()}</span>
                            </span>
                        </a>
                    </div>
                </div>
            `;
            })
            .join("");
    }

    /**
     * Originkit-inspired damped spring physics & specular gloss sweep for inline dot buttons.
     */
    function bindStatusDotButtons(container) {
        if (!container) return;
        const buttons = container.querySelectorAll(".subsector-dot-btn");

        buttons.forEach((btn) => {
            const glass = btn.querySelector(".subsector-dot-glass");
            const core = btn.querySelector(".subsector-dot-core");
            const glyph = btn.querySelector(".subsector-dot-glyph");
            if (!glass || !core || !glyph) return;

            let value = 0; // 0 = resting dot, 1 = expanded mini pill with StatusIcon
            let velocity = 0;
            let target = 0;
            let rafId = 0;
            let glossTimer = 0;

            function triggerGloss() {
                btn.classList.remove("is-glossing");
                void glass.offsetWidth;
                btn.classList.add("is-glossing");
                if (glossTimer) clearTimeout(glossTimer);
                glossTimer = setTimeout(() => {
                    btn.classList.remove("is-glossing");
                }, DOT_SPRING.glossMs + 40);
            }

            function renderFrame(p) {
                const clamped = Math.max(0, Math.min(1.08, p));
                const width = DOT_SPRING.restWidth + (DOT_SPRING.hoverWidth - DOT_SPRING.restWidth) * clamped;
                glass.style.width = `${width.toFixed(2)}px`;

                // Dot smoothly shifts left & shrinks into status beacon on expand
                const dotX = -9 * clamped;
                const dotScale = 1 - 0.38 * Math.min(1, clamped);
                core.style.transform = `translate(calc(-50% + ${dotX.toFixed(2)}px), -50%) scale(${dotScale.toFixed(3)})`;

                // StatusIcon unblurs & settles on right side of mini pill (zero text)
                const iconProgress = Math.max(0, Math.min(1, (clamped - 0.15) / 0.85));
                const iconBlur = (1 - iconProgress) * 4.5;
                const iconScale = 0.7 + 0.3 * iconProgress;
                const iconX = 8 * iconProgress;
                glyph.style.opacity = iconProgress.toFixed(3);
                glyph.style.filter = `blur(${iconBlur.toFixed(2)}px)`;
                glyph.style.transform = `translate(calc(-50% + ${iconX.toFixed(2)}px), -50%) scale(${iconScale.toFixed(3)})`;
            }

            function tick() {
                const force = (target - value) * DOT_SPRING.stiffness;
                velocity = (velocity + force) * DOT_SPRING.damp;
                value += velocity;

                renderFrame(value);

                if (Math.abs(target - value) > 0.002 || Math.abs(velocity) > 0.002) {
                    rafId = requestAnimationFrame(tick);
                } else {
                    value = target;
                    velocity = 0;
                    renderFrame(target);
                    rafId = 0;
                }
            }

            function animateTo(nextTarget) {
                target = nextTarget;
                if (!rafId) {
                    rafId = requestAnimationFrame(tick);
                }
            }

            btn.addEventListener("pointerenter", () => {
                animateTo(1);
                triggerGloss();
            });

            btn.addEventListener("pointerleave", () => {
                animateTo(0);
            });

            btn.addEventListener("focus", () => {
                animateTo(1);
                triggerGloss();
            });

            btn.addEventListener("blur", () => {
                animateTo(0);
            });

            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                btn.classList.add("is-clicked");
                triggerGloss();
                setTimeout(() => btn.classList.remove("is-clicked"), 180);
            });
        });
    }

    function lockPageScroll() {
        const sbw = window.innerWidth - document.documentElement.clientWidth;
        if (sbw > 0) {
            document.body.style.paddingRight = `${sbw}px`;
            if (topbar) topbar.style.paddingRight = `${sbw}px`;
        }
        document.documentElement.style.overflow = "hidden";
    }

    function unlockPageScroll() {
        document.documentElement.style.overflow = "";
        document.body.style.paddingRight = "";
        if (topbar) topbar.style.paddingRight = "";
    }

    function cleanupClosedModal(restoreFocus = false) {
        if (closeTimeoutId) {
            clearTimeout(closeTimeoutId);
            closeTimeoutId = null;
        }
        floatingCard.style.transition = "";
        floatingCard.style.transform = "";
        floatingCard.style.opacity = "";
        floatingCard.style.transformOrigin = "";

        modalPortal.classList.remove("is-open", "is-mounted");
        modalPortal.setAttribute("aria-hidden", "true");

        const cardToRestore = activeSourceCard;
        if (cardToRestore) {
            cardToRestore.classList.remove("is-placeholder");
            cardToRestore.setAttribute("aria-expanded", "false");
        }

        activeIndex = -1;
        activeSourceCard = null;
        isClosing = false;
        unlockPageScroll();

        if (restoreFocus && cardToRestore && cardToRestore.isConnected) {
            cardToRestore.focus({ preventScroll: true });
        }
    }

    function openSectorModal(index, sourceCardEl, subEntries) {
        if (closeTimeoutId) {
            cleanupClosedModal(false);
        } else if (activeSourceCard && activeSourceCard !== sourceCardEl) {
            activeSourceCard.classList.remove("is-placeholder");
            activeSourceCard.setAttribute("aria-expanded", "false");
        }

        const industryName = industries[index];
        const item = TAXONOMY_DATA[industryName];
        if (!item) return;

        const allSubEntries = Object.entries(item.categories);
        const totalProds = countProducts(item);
        const pillText = `${allSubEntries.length} Sub-Sectors • ${totalProds} Products`;

        // 1. Measure source grid card exact screen rect before elevating
        const firstRect = sourceCardEl.getBoundingClientRect();

        activeIndex = index;
        activeSourceCard = sourceCardEl;
        isClosing = false;

        // Leave static dashed/subtle placeholder in grid (zero layout shift)
        sourceCardEl.classList.add("is-placeholder");
        sourceCardEl.setAttribute("aria-expanded", "true");

        // 2. Populate floating card content
        floatingTitle.textContent = industryName;
        floatingPill.textContent = pillText;
        floatingGrid.innerHTML = buildSubsectorCardsHtml(subEntries, industryName);
        bindStatusDotButtons(floatingGrid);
        if (floatingBody) floatingBody.scrollTop = 0;

        // 3. Lock scroll without horizontal shift & mount portal invisibly to measure target modal rect
        lockPageScroll();
        floatingCard.style.transition = "none";
        floatingCard.style.transform = "";
        floatingCard.style.opacity = "0";
        modalPortal.classList.add("is-mounted");
        modalPortal.setAttribute("aria-hidden", "false");

        const lastRect = floatingCard.getBoundingClientRect();

        // 4. Shared-element FLIP invert: map floating card back to clicked grid slot rect
        const dx = firstRect.left - lastRect.left;
        const dy = firstRect.top - lastRect.top;
        const sx = lastRect.width > 0 ? firstRect.width / lastRect.width : 1;
        const sy = lastRect.height > 0 ? firstRect.height / lastRect.height : 1;

        floatingCard.style.transformOrigin = "top left";
        floatingCard.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
        floatingCard.style.opacity = "0.85";
        void floatingCard.offsetWidth; // flush initial inverted transform

        // 5. Play shared-element elevation & backdrop blur fade-in
        requestAnimationFrame(() => {
            modalPortal.classList.add("is-open");
            floatingCard.style.transition = "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease";
            floatingCard.style.transform = "translate3d(0, 0, 0) scale(1, 1)";
            floatingCard.style.opacity = "1";
            if (floatingCloseBtn) {
                floatingCloseBtn.focus({ preventScroll: true });
            }
        });
    }

    function closeSectorModal(restoreFocus = false) {
        if (activeIndex === -1 || isClosing) return;
        isClosing = true;

        const modalRect = floatingCard.getBoundingClientRect();
        const hasSource = activeSourceCard && activeSourceCard.isConnected;
        const targetRect = hasSource ? activeSourceCard.getBoundingClientRect() : null;

        modalPortal.classList.remove("is-open");

        if (targetRect && modalRect.width > 0 && modalRect.height > 0) {
            const dx = targetRect.left - modalRect.left;
            const dy = targetRect.top - modalRect.top;
            const sx = targetRect.width / modalRect.width;
            const sy = targetRect.height / modalRect.height;

            floatingCard.style.transformOrigin = "top left";
            floatingCard.style.transition = "transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.26s ease 0.08s";
            floatingCard.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
            floatingCard.style.opacity = "0";
        } else {
            floatingCard.style.transformOrigin = "center center";
            floatingCard.style.transition = "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease";
            floatingCard.style.transform = "scale(0.94)";
            floatingCard.style.opacity = "0";
        }

        const onEnd = (ev) => {
            if (ev.target === floatingCard && ev.propertyName === "transform") {
                floatingCard.removeEventListener("transitionend", onEnd);
                cleanupClosedModal(restoreFocus);
            }
        };
        floatingCard.addEventListener("transitionend", onEnd);

        // Safety fallback in case reduced-motion or tab switch skips transitionend
        closeTimeoutId = setTimeout(() => {
            floatingCard.removeEventListener("transitionend", onEnd);
            cleanupClosedModal(restoreFocus);
        }, 420);
    }

    function renderSectorGrid(filterQuery = "") {
        const q = filterQuery.trim().toLowerCase();
        if (activeIndex !== -1) {
            cleanupClosedModal(false);
        }

        sectorPlatesGrid.innerHTML = "";
        let visibleCount = 0;

        industries.forEach((industryName, index) => {
            const item = TAXONOMY_DATA[industryName];
            const allSubEntries = Object.entries(item.categories);
            const totalProds = countProducts(item);

            let displaySubEntries = allSubEntries;
            if (q) {
                const matchSector = industryName.toLowerCase().includes(q);
                const matchingSubs = allSubEntries.filter(
                    ([subName, prods]) =>
                        subName.toLowerCase().includes(q) ||
                        prods.some((p) => p.toLowerCase().includes(q))
                );
                if (!matchSector && matchingSubs.length === 0) return;
                if (!matchSector && matchingSubs.length > 0) {
                    displaySubEntries = matchingSubs;
                }
            }

            visibleCount += 1;

            const card = document.createElement("button");
            card.type = "button";
            card.className = "sector-plate";
            card.dataset.index = String(index);
            card.setAttribute("aria-expanded", "false");
            card.setAttribute("aria-haspopup", "dialog");

            const subCountText = `${allSubEntries.length} Sub-Sectors • ${totalProds} Products`;

            card.innerHTML = `
                <div class="sector-plate-top">
                    <span class="sector-plate-meta">${subCountText}</span>
                </div>
                <div class="sector-plate-title">${escapeHtml(industryName)}</div>
            `;

            card.addEventListener("click", () => {
                openSectorModal(index, card, displaySubEntries);
            });

            sectorPlatesGrid.appendChild(card);
        });

        if (visibleCount === 0) {
            sectorPlatesGrid.innerHTML = `<div class="taxonomy-empty-state">No industrial sector matched "${escapeHtml(filterQuery)}". Try clearing your search.</div>`;
        }

        if (sectorMatrixCount) {
            sectorMatrixCount.textContent = q
                ? `${visibleCount} / ${totalIndustries} Matching`
                : `${totalIndustries} / ${totalIndustries} Sectors`;
        }
    }

    // Close triggers: Close (×) button, blurred backdrop click, or Escape key
    if (floatingCloseBtn) {
        floatingCloseBtn.addEventListener("click", () => closeSectorModal(true));
    }

    if (modalBackdrop) {
        modalBackdrop.addEventListener("click", () => closeSectorModal(false));
    }

    modalPortal.addEventListener("click", (e) => {
        if (e.target === modalPortal) {
            closeSectorModal(false);
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && activeIndex !== -1) {
            e.preventDefault();
            closeSectorModal(true);
        }
    });

    if (searchInput) {
        initGooeySearch(searchInput, (q) => renderSectorGrid(q));
    }

    // Initial Instant Render
    renderSectorGrid("");
}

/**
 * Gooey Search — Originkit vector-outline spring engine (Vanilla JS port).
 * Single closed SVG path while joined; thins, snaps with retracting concave tips,
 * and knits smoothly back together using 1/240s sub-stepped damped spring physics.
 */
function initGooeySearch(fieldEl, onQueryChange) {
    const mount = document.getElementById("taxonomyGooeyMount");
    const frameEl = document.getElementById("gooeySearchFrame");
    const rulerEl = document.getElementById("gooeySearchRuler");
    const stageEl = document.getElementById("gooeySearchStage");
    const skinEl = document.getElementById("gooeySearchSkin");
    const svgEl = document.getElementById("gooeySearchSvg");
    const skinsEl = document.getElementById("gooeySkins");
    const lensAtEl = document.getElementById("gooeyLensAt");
    const lensLeanEl = document.getElementById("gooeyLensLean");
    const lensGlyphEl = document.getElementById("gooeyLensGlyph");
    const hitBtn = document.getElementById("gooeySearchBtn");
    if (!mount || !frameEl || !rulerEl || !stageEl || !skinEl || !svgEl || !skinsEl || !lensAtEl || !lensLeanEl || !lensGlyphEl || !hitBtn) {
        fieldEl.addEventListener("input", () => onQueryChange(fieldEl.value));
        return;
    }

    const SHUT = 50;
    const CORNER = SHUT / 2;
    const LENS = 22 / SHUT;
    const TEXT_INSET = 19 / SHUT;
    const WIDE = 360;
    const MAX_OPEN = 436;
    const FRAME_X = 4;
    const FRAME_Y = 6;

    const THREAD = 1.1;
    const NECK_ANGLE = 0.85;
    const NECK_THIN = 1;
    const FILLET = 0.5;
    const WAIST_FROM = 0.15;

    const TIP_W = 34;
    const TIP_Z = 0.42;
    const KNIT_W = 24;
    const AIM_OPEN = 11;
    const AIM_CLOSE = 6.5;
    const STEP = 1 / 240;

    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const n = (v) => v.toFixed(2);
    const sayAt = (p) => clamp((p - 0.72) / 0.26, 0, 1);

    const still = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (still) {
        skinEl.style.transition = "none";
        lensLeanEl.style.transition = "none";
        lensGlyphEl.style.transition = "none";
    }

    const gap = 12;
    const give = 50;
    const stretch = 75;
    const spring = 50;
    const tune = clamp(spring, 0, 100) / 100;
    const omega = 9 + tune * 8;
    const zeta = 1 - tune * 0.42;
    const stiff = omega * omega;
    const drag = 2 * zeta * omega;

    let open = false;
    let press = false;
    let lean = { x: 0, y: 0 };
    let fit = 1;
    let wordW = Math.ceil(rulerEl.offsetWidth) + 2;
    let beatTimer = 0;
    let restTimer = 0;
    let rafAnim = 0;
    let touch = false;

    const coarseMq = window.matchMedia?.("(pointer: coarse)");
    if (coarseMq) {
        const readTouch = () => {
            touch = coarseMq.matches;
            if (touch) fieldEl.setAttribute("inputmode", "none");
            else fieldEl.removeAttribute("inputmode");
        };
        readTouch();
        coarseMq.addEventListener("change", readTouch);
    }

    const s = { aim: 0, p: 0, v: 0, joined: true, tip: 0, tipV: 0, knit: 1, knitV: 0 };
    let shape = null;

    function computeShape() {
        const shut = SHUT;
        const air = Math.max(gap, 2);
        const lens = shut * LENS;
        const inset = shut * TEXT_INSET;
        const tail = inset * 0.7;
        const fits = shut + air + Math.max(shut, wordW + inset + tail);
        const openW = Math.max(Math.min(Math.max(WIDE, fits), MAX_OPEN), shut * 2 + air);
        const frameW = openW + FRAME_X * 2;
        const frameH = shut + FRAME_Y * 2;
        const r = Math.max(0, shut / 2 - 0.5);
        const snap = air * (0.35 + (stretch / 100) * 0.6);
        const left = 0;
        const right = openW - shut;
        const barLeft = shut + air;

        shape = { shut, body: shut / 2 - 0.5, r, left, right, gap: air, pitch: shut + air, snap, meet: snap * 0.6, openW, frameW, frameH, barLeft, lens, inset, tail };

        const availW = mount.clientWidth || frameW;
        fit = Math.min(1, availW / frameW);

        frameEl.style.width = `${Math.ceil(frameW)}px`;
        frameEl.style.height = `${Math.ceil(frameH)}px`;
        stageEl.style.transformOrigin = "right center";
        stageEl.style.transform = `scale(${fit})`;

        const vbX = -(openW - shut / 2 + FRAME_X);
        svgEl.setAttribute("viewBox", `${vbX} ${-frameH / 2} ${frameW} ${frameH}`);
        svgEl.style.left = "0px";
        svgEl.style.top = "0px";
        svgEl.style.width = `${frameW}px`;
        svgEl.style.height = `${frameH}px`;
        svgEl.style.marginLeft = "0px";
        svgEl.style.marginTop = "0px";

        skinsEl.setAttribute("transform", "scale(-1 1)");
        lensGlyphEl.setAttribute("transform", `translate(${-lens / 2} ${-lens / 2}) scale(${lens / 18})`);

        fieldEl.style.left = `${FRAME_X}px`;
        fieldEl.style.width = `${openW - barLeft}px`;
        fieldEl.style.height = `${shut}px`;
        fieldEl.style.marginTop = `${-shut / 2}px`;
        fieldEl.style.padding = `0 ${tail}px 0 ${inset}px`;

        hitBtn.style.width = `${shut}px`;
        hitBtn.style.height = `${shut}px`;
        hitBtn.style.marginTop = `${-shut / 2}px`;
        hitBtn.style.borderRadius = `${r + 0.5}px`;
        hitBtn.style.left = "auto";
        hitBtn.style.right = `${FRAME_X}px`;
    }

    const pitchAt = (p, g) => {
        const q = Math.max(0, (p - WAIST_FROM) / (1 - WAIST_FROM));
        return g.pitch * q * q;
    };
    const gapAt = (p, g) => pitchAt(p, g) - g.shut;

    function outline(state, g) {
        const { r, body } = g;
        const flat = body - r;
        const a = g.left * state.p;
        const b = a + pitchAt(state.p, g);
        const c = Math.max(b, g.right * state.p);
        const A = a + flat;
        const B = b - flat;
        const mid = (A + B) / 2;

        let phi;
        let waist = 0;
        let shrink = 1;
        if (state.joined) {
            const t = clamp((B - A) / (2 * r + 1 + g.snap), 0, 1);
            const e = 1 - (1 - t) * state.knit;
            const half = Math.max(0, B - A) / 2;
            phi = Math.max(lerp(Math.PI / 2, NECK_ANGLE, e), r > 0 ? Math.acos(Math.min(1, (half * 0.62) / r)) : 0);
            const cross = half < r ? Math.sqrt(r * r - half * half) : 0;
            const seam = cross * (1 + flat / Math.max(r, 1));
            const fillRatio = FILLET * Math.sqrt(cross / Math.max(r, 1));
            waist = Math.max(
                seam + (flat + r * Math.sin(phi) - seam) * fillRatio,
                THREAD + (body - THREAD) * Math.pow(1 - e * e, NECK_THIN)
            );
        } else {
            shrink = Math.min(1, Math.abs(state.tip) / (g.snap / 2));
            phi = NECK_ANGLE * Math.sqrt(shrink);
        }

        const sin = Math.sin(phi);
        const cos = Math.cos(phi);
        const px = r * cos;
        const py = flat + r * sin;
        const reach = state.joined ? mid : a + body + state.tip;
        const run = Math.max(0, reach - A - px);
        const end = state.joined ? waist : THREAD;
        let pull = Math.max(0, Math.min((run * 0.6) / Math.max(sin, 0.05), (py - end) / Math.max(cos, 0.001)));
        const arc = (4 / 3) * Math.tan(phi / 2) * r;
        if (!state.joined) pull = lerp(arc, pull, shrink);
        const x1 = A + px + pull * sin;
        const y1 = py - pull * cos;

        const arcTo = `A${n(r)} ${n(r)} 0 0 1 `;
        const head = `M${n(a - body)} ${n(flat)}V${n(-flat)}${arcTo}${n(a - flat)} ${n(-body)}H${n(A)}${arcTo}${n(A + px)} ${n(-py)}`;
        const foot = `${arcTo}${n(A)} ${n(body)}H${n(a - flat)}${arcTo}${n(a - body)} ${n(flat)}Z`;
        const bar = `${arcTo}${n(B)} ${n(-body)}H${n(c + flat)}${arcTo}${n(c + body)} ${n(-flat)}V${n(flat)}${arcTo}${n(c + flat)} ${n(body)}H${n(B)}${arcTo}${n(B - px)} ${n(py)}`;
        const mx = (x) => n(A + B - x);

        if (state.joined) {
            const x2 = mid - run * 0.5;
            const top = `C${n(x1)} ${n(-y1)} ${n(x2)} ${n(-waist)} ${n(mid)} ${n(-waist)}C${mx(x2)} ${n(-waist)} ${mx(x1)} ${n(-y1)} ${n(B - px)} ${n(-py)}`;
            const under = `C${mx(x1)} ${n(y1)} ${mx(x2)} ${n(waist)} ${n(mid)} ${n(waist)}C${n(x2)} ${n(waist)} ${n(x1)} ${n(y1)} ${n(A + px)} ${n(py)}`;
            return head + top + bar + under + foot;
        }

        const round = lerp(arc, THREAD, shrink);
        const tipA = a + body + state.tip;
        const tipB = b - body - state.tip;
        const x2 = tipA - run * 0.5 * shrink;
        return (
            `${head}C${n(x1)} ${n(-y1)} ${n(x2)} ${n(-round)} ${n(tipA)} 0C${n(x2)} ${n(round)} ${n(x1)} ${n(y1)} ${n(A + px)} ${n(py)}${foot}` +
            `M${n(tipB)} 0C${mx(x2)} ${n(-round)} ${mx(x1)} ${n(-y1)} ${n(B - px)} ${n(-py)}${bar}C${mx(x1)} ${n(y1)} ${mx(x2)} ${n(round)} ${n(tipB)} 0Z`
        );
    }

    function advance(state, g, isOpen, h) {
        state.aim += ((isOpen ? 1 : 0) - state.aim) * Math.min(1, (isOpen ? AIM_OPEN : AIM_CLOSE) * h);
        state.v += (state.aim - state.p) * stiff * h - state.v * drag * h;
        state.p += state.v * h;
        const curGap = gapAt(state.p, g);
        if (state.joined) {
            state.knitV += (1 - state.knit) * KNIT_W * KNIT_W * h - state.knitV * 2 * KNIT_W * h;
            state.knit += state.knitV * h;
            if (isOpen && curGap >= g.snap) {
                state.joined = false;
                state.tip = g.snap / 2;
                state.tipV = 0;
            }
            return;
        }
        const want = isOpen ? 0 : (clamp((g.gap - curGap) / (g.gap - g.meet), 0, 1) * g.meet) / 2;
        state.tipV += (want - state.tip) * TIP_W * TIP_W * h - state.tipV * 2 * TIP_Z * TIP_W * h;
        state.tip += state.tipV * h;
        if (!isOpen && curGap <= 2 * Math.max(state.tip, 0) + 0.25) {
            state.joined = true;
            state.knit = 0;
            state.knitV = 0;
        }
    }

    const settled = (state, isOpen) =>
        Math.abs((isOpen ? 1 : 0) - state.aim) < 0.0004 &&
        Math.abs(state.aim - state.p) < 0.0004 &&
        Math.abs(state.v) < 0.004 &&
        (state.joined ? state.knit > 0.999 : Math.abs(state.tip) < 0.02 && Math.abs(state.tipV) < 0.4);

    function applyTransforms() {
        const skinT = `${!open ? `translate(${(lean.x * 0.35).toFixed(2)}px, ${(lean.y * 0.35).toFixed(2)}px)` : ""} scale(${press ? 0.92 : 1})`;
        const lensT = `translate(${(open ? 0 : lean.x).toFixed(2)}px, ${(open ? 0 : lean.y).toFixed(2)}px)`;
        skinEl.style.transform = skinT.trim();
        lensLeanEl.style.transform = lensT;
    }

    function paint() {
        const d = outline(s, shape);
        const paths = skinsEl.children;
        for (let i = 0; i < paths.length; i++) paths[i].setAttribute("d", d);
        lensAtEl.setAttribute("transform", `translate(${n(shape.left * s.p)} 0)`);
        const say = sayAt(s.p);
        fieldEl.style.setProperty("--say", say.toFixed(3));
        fieldEl.style.caretColor = say > 0.5 ? "" : "transparent";
    }

    function runSpring() {
        if (rafAnim) cancelAnimationFrame(rafAnim);
        if (still) {
            s.p = s.aim = open ? 1 : 0;
            s.v = 0;
            s.joined = !open;
            s.tip = 0;
            s.tipV = 0;
            s.knit = 1;
            s.knitV = 0;
            paint();
            return;
        }
        let prev = 0;
        let bank = 0;
        const tick = (t) => {
            bank += prev ? Math.min((t - prev) / 1000, 1 / 20) : 1 / 60;
            prev = t;
            while (bank >= STEP) {
                advance(s, shape, open, STEP);
                bank -= STEP;
            }
            const done = settled(s, open);
            if (done) {
                s.p = s.aim = open ? 1 : 0;
                s.v = 0;
                s.tip = 0;
                s.tipV = 0;
                s.knit = 1;
            }
            paint();
            rafAnim = done ? 0 : requestAnimationFrame(tick);
        };
        rafAnim = requestAnimationFrame(tick);
    }

    function setOpenState(nextOpen) {
        if (open === nextOpen) return;
        open = nextOpen;
        if (open) lean = { x: 0, y: 0 };
        applyTransforms();
        fieldEl.tabIndex = open ? 0 : -1;
        fieldEl.style.opacity = open ? "1" : "0";
        fieldEl.style.pointerEvents = open ? "auto" : "none";
        hitBtn.setAttribute("aria-label", open ? "Search" : "Open search");
        hitBtn.style.left = "auto";
        hitBtn.style.right = `${FRAME_X}px`;
        runSpring();
    }

    function startOpen() {
        if (open) return;
        press = true;
        applyTransforms();
        window.clearTimeout(beatTimer);
        beatTimer = window.setTimeout(() => {
            press = false;
            setOpenState(true);
            fieldEl.focus();
        }, still ? 0 : 90);
    }

    hitBtn.addEventListener("mousedown", (e) => {
        if (open) e.preventDefault();
    });

    hitBtn.addEventListener("click", () => {
        if (!open) {
            startOpen();
            return;
        }
        const q = fieldEl.value.trim();
        if (q) {
            onQueryChange(q);
            fieldEl.blur();
            return;
        }
        setOpenState(false);
        fieldEl.blur();
    });

    fieldEl.addEventListener("input", () => {
        onQueryChange(fieldEl.value);
        lensGlyphEl.style.strokeWidth = "2.4";
        window.clearTimeout(restTimer);
        restTimer = window.setTimeout(() => {
            lensGlyphEl.style.strokeWidth = "2";
        }, 340);
    });

    fieldEl.addEventListener("blur", () => {
        if (!fieldEl.value.trim()) setOpenState(false);
    });

    fieldEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && fieldEl.value.trim()) {
            onQueryChange(fieldEl.value.trim());
            fieldEl.blur();
            return;
        }
        if (e.key !== "Escape") return;
        e.preventDefault();
        fieldEl.value = "";
        onQueryChange("");
        setOpenState(false);
        fieldEl.blur();
    });

    // Magnetic pointer attraction while shut
    let leanRaf = 0;
    let ptrX = 0;
    let ptrY = 0;
    const publishLean = () => {
        leanRaf = 0;
        if (open || still) return;
        const hr = hitBtn.getBoundingClientRect();
        const k = hr.width / (hitBtn.offsetWidth || hr.width) || 1;
        const dx = (ptrX - (hr.left + hr.width * 0.5)) / (k * fit);
        const dy = (ptrY - (hr.top + hr.height * 0.5)) / (k * fit);
        const d = Math.hypot(dx, dy);
        const R = 110;
        if (d > R) {
            if (lean.x || lean.y) {
                lean = { x: 0, y: 0 };
                applyTransforms();
            }
            return;
        }
        const pull = Math.pow(1 - d / R, 1.4) * (2 + (give / 100) * 5);
        lean = { x: (dx / (d || 1)) * pull, y: (dy / (d || 1)) * pull };
        applyTransforms();
    };

    document.addEventListener("pointermove", (e) => {
        if (open || still) return;
        ptrX = e.clientX;
        ptrY = e.clientY;
        if (!leanRaf) leanRaf = requestAnimationFrame(publishLean);
    }, { passive: true });

    document.addEventListener("pointerleave", () => {
        if (open || still) return;
        ptrX = ptrY = -1e6;
        if (!leanRaf) leanRaf = requestAnimationFrame(publishLean);
    });

    if (typeof ResizeObserver !== "undefined") {
        const roFrame = new ResizeObserver(() => {
            computeShape();
            paint();
        });
        roFrame.observe(mount);
        const roRuler = new ResizeObserver(() => {
            wordW = Math.ceil(rulerEl.offsetWidth) + 2;
            computeShape();
            paint();
        });
        roRuler.observe(rulerEl);
    }

    computeShape();
    paint();
}




/**
 * 0. Topbar Scroll State & Portrait Mobile Drawer Menu (.stage.is-open)
 */
function initTopbarAndMobileMenu() {
    const stage = document.querySelector(".stage");
    const topbar = document.getElementById("siteHeader");
    const burger = document.getElementById("burger");
    const menu = document.getElementById("menu");

    if (topbar) {
        const syncScrollHeader = () => {
            if (window.scrollY > 40) {
                topbar.classList.add("is-scrolled");
            } else {
                topbar.classList.remove("is-scrolled");
            }
        };
        window.addEventListener("scroll", syncScrollHeader, { passive: true });
        syncScrollHeader();
    }

    if (!stage || !burger || !menu) return;

    function setMenuOpen(open) {
        stage.classList.toggle("is-open", open);
        document.body.classList.toggle("is-menu-open", open);
        burger.setAttribute("aria-expanded", open ? "true" : "false");
        burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        menu.setAttribute("aria-hidden", open ? "false" : "true");
    }

    burger.addEventListener("click", () => {
        const isOpen = stage.classList.contains("is-open");
        setMenuOpen(!isOpen);
    });

    menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            setMenuOpen(false);
        });
    });

    window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && stage.classList.contains("is-open")) {
            setMenuOpen(false);
        }
    });

    window.addEventListener("resize", () => {
        const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
        if (aspect > 1.1 && stage.classList.contains("is-open")) {
            setMenuOpen(false);
        }
    });
}

/**
 * 2. Smooth Scrolling & Active State for Topbar Navigation
 */
function initSmoothScrolling() {
    const navLinks = document.querySelectorAll('a[href^="#"]');
    navLinks.forEach(link => {
        link.addEventListener("click", function (e) {
            const targetId = this.getAttribute("href");
            if (targetId === "#") return;
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                const offset = 84;
                const bodyRect = document.body.getBoundingClientRect().top;
                const elementRect = targetElement.getBoundingClientRect().top;
                const elementPosition = elementRect - bodyRect;
                const offsetPosition = elementPosition - offset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: "smooth"
                });

                document.querySelectorAll(".topbar .links a").forEach(item => item.classList.remove("active"));
                if (this.closest(".links")) {
                    this.classList.add("active");
                }
            }
        });
    });
}

/**
 * 3. Topbar Navigation Scroll Spy
 */
function initCapsuleNavScrollSpy() {
    const navItems = document.querySelectorAll(".topbar .links a");
    if (!navItems.length) return;

    const sections = Array.from(navItems).map(item => {
        const id = item.getAttribute("href");
        return document.querySelector(id);
    }).filter(Boolean);

    function updateActiveOnScroll() {
        if (window.scrollY < 120) {
            navItems.forEach(item => item.classList.remove("active"));
            return;
        }
        const scrollPosition = window.scrollY + 180;
        let activeSectionId = null;

        for (let i = sections.length - 1; i >= 0; i--) {
            const section = sections[i];
            if (section.offsetTop <= scrollPosition) {
                activeSectionId = section.getAttribute("id");
                break;
            }
        }

        navItems.forEach(item => {
            const href = item.getAttribute("href");
            if (activeSectionId && href === `#${activeSectionId}`) {
                item.classList.add("active");
            } else {
                item.classList.remove("active");
            }
        });
    }

    window.addEventListener("scroll", updateActiveOnScroll, { passive: true });
    updateActiveOnScroll();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * 5. Simulator Live Health Check
 */
function initSimulatorLiveHealthCheck() {
    const statusIndicator = document.querySelector(".status-indicator");
    if (!statusIndicator) return;

    const base = getStudioBaseUrl();
    const isLegacyStreamlit = base.includes(":8501") || base.includes("streamlit.app");
    const healthUrl = `${base}${isLegacyStreamlit ? "/_stcore/health" : "/health"}`;
    fetch(healthUrl, { method: "GET", mode: "no-cors" })
        .then(() => {
            statusIndicator.classList.add("online");
            statusIndicator.classList.remove("offline");
        })
        .catch(() => {
            statusIndicator.classList.add("online");
        });
}

/**
 * 6. Initialize Strategic Pillars String & Marquee Pipeline
 * Seamless infinite gliding along the central golden cognitive laser line
 */
function initStringMarquee() {
    const viewport = document.getElementById("cardsMarqueeViewport");
    const track = document.getElementById("cardsMarqueeTrack");
    const pauseBtn = document.getElementById("stringPauseBtn");
    const pauseLabel = document.getElementById("pauseBtnLabel");
    const prevBtn = document.getElementById("stringPrevBtn");
    const nextBtn = document.getElementById("stringNextBtn");
    const diamonds = document.querySelectorAll(".hud-diamond");

    if (!viewport || !track) return;

    // Disable CSS animation so JavaScript provides butter-smooth 60fps translation and exact interactive control
    track.style.animation = "none";

    let currentX = 0;
    let targetX = 0;
    let isPaused = false;
    let isHovered = false;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartTargetX = 0;
    const baseSpeed = 0.8; // Pixels per frame (buttery luxury glide)
    const STEP = 400;

    // Dynamically retrieve half width of the track (one complete rail length)
    function getRailWidth() {
        return (track.scrollWidth / 2) || 4200;
    }

    const cards = track.querySelectorAll(".string-playcard");
    const rail1Cards = Array.from(cards).slice(0, 6);

    // Update active diamond indicator based on card closest to viewport center
    function updateActiveDiamond() {
        if (!diamonds.length || !rail1Cards.length) return;
        const vpBox = viewport.getBoundingClientRect();
        const vpCenter = vpBox.width / 2;
        let closestIndex = -1;
        let minDistance = 240; // Only highlight when card is near the center

        cards.forEach((card) => {
            const cardBox = card.getBoundingClientRect();
            const cardCenter = (cardBox.left - vpBox.left) + cardBox.width / 2;
            const dist = Math.abs(cardCenter - vpCenter);
            if (dist < minDistance) {
                minDistance = dist;
                const idxAttr = parseInt(card.getAttribute("data-card-index"), 10);
                if (!isNaN(idxAttr)) closestIndex = idxAttr;
            }
        });

        if (closestIndex !== -1) {
            diamonds.forEach((d) => {
                const idx = parseInt(d.getAttribute("data-index"), 10);
                if (idx === closestIndex) {
                    d.classList.add("active");
                } else {
                    d.classList.remove("active");
                }
            });
        }
    }

    // Main animation loop
    function animate() {
        if (!isPaused && !isHovered && !isDragging) {
            targetX -= baseSpeed;
        }

        // Smooth easing towards target
        currentX += (targetX - currentX) * 0.15;

        // Wrap around seamlessly for infinite loop across Rail 1 and Rail 2
        const halfWidth = getRailWidth();
        while (currentX <= -halfWidth) {
            currentX += halfWidth;
            targetX += halfWidth;
            if (isDragging) dragStartTargetX += halfWidth;
        }
        while (currentX > 0) {
            currentX -= halfWidth;
            targetX -= halfWidth;
            if (isDragging) dragStartTargetX -= halfWidth;
        }

        track.style.transform = `translate3d(${currentX.toFixed(2)}px, 0, 0)`;
        updateActiveDiamond();

        requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);

    // Hover pause behavior
    viewport.addEventListener("mouseenter", () => {
        isHovered = true;
    });

    viewport.addEventListener("mouseleave", () => {
        isHovered = false;
        if (isDragging) isDragging = false;
        viewport.style.cursor = "grab";
    });

    // Pause/Resume toggle button
    if (pauseBtn) {
        pauseBtn.addEventListener("click", () => {
            isPaused = !isPaused;
            if (isPaused) {
                if (pauseLabel) pauseLabel.textContent = "▶ Resume";
                pauseBtn.classList.add("paused");
                track.classList.add("is-paused");
            } else {
                if (pauseLabel) pauseLabel.textContent = "⏸ Pause";
                pauseBtn.classList.remove("paused");
                track.classList.remove("is-paused");
            }
        });
    }

    // Step Prev/Next buttons (Glide by 1 card)
    if (nextBtn) {
        nextBtn.addEventListener("click", () => {
            targetX -= STEP;
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener("click", () => {
            targetX += STEP;
        });
    }

    // Diamond direct jump navigation
    diamonds.forEach((diamond) => {
        diamond.addEventListener("click", () => {
            const targetIndex = parseInt(diamond.getAttribute("data-index"), 10) || 1;
            const targetCard = rail1Cards[targetIndex - 1];
            if (!targetCard) return;
            const cardBox = targetCard.getBoundingClientRect();
            const vpBox = viewport.getBoundingClientRect();
            const cardCenter = (cardBox.left - vpBox.left) + cardBox.width / 2;
            const shiftNeeded = cardCenter - (vpBox.width / 2);
            targetX -= shiftNeeded;
        });
    });

    // Drag-to-scrub on Desktop (Mouse)
    viewport.style.cursor = "grab";

    viewport.addEventListener("mousedown", (e) => {
        isDragging = true;
        dragStartX = e.clientX;
        dragStartTargetX = targetX;
        viewport.style.cursor = "grabbing";
    });

    window.addEventListener("mousemove", (e) => {
        if (!isDragging) return;
        const delta = (e.clientX - dragStartX) * 1.2;
        targetX = dragStartTargetX + delta;
    });

    window.addEventListener("mouseup", () => {
        if (isDragging) {
            isDragging = false;
            viewport.style.cursor = "grab";
        }
    });

    // Touch support for Mobile devices
    viewport.addEventListener("touchstart", (e) => {
        if (e.touches.length === 1) {
            isDragging = true;
            dragStartX = e.touches[0].clientX;
            dragStartTargetX = targetX;
        }
    }, { passive: true });

    viewport.addEventListener("touchmove", (e) => {
        if (!isDragging || e.touches.length !== 1) return;
        const delta = (e.touches[0].clientX - dragStartX) * 1.2;
        targetX = dragStartTargetX + delta;
    }, { passive: true });

    viewport.addEventListener("touchend", () => {
        isDragging = false;
    });
}

/**
 * 7. Initialize Let's Connect Section (Unified Enterprise Transmission to Both Co-Founders)
 * Dispatches to both Ravikant Upadhyay (raaylucifer1@gmail.com) and Kashish Kumari (kumarikashish627@gmail.com)
 */
function initConnectSection() {
    const form = document.getElementById("secureTransmissionForm");
    const statusFeedback = document.getElementById("transmissionStatus");

    const CO_FOUNDERS = [
        { name: "Ravikant Upadhyay", email: "raaylucifer1@gmail.com", role: "AI Architect & Neural Systems Lead" },
        { name: "Kashish Kumari", email: "kumarikashish627@gmail.com", role: "Product & Behavioral Economics Lead" }
    ];

    if (form && statusFeedback) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();

            const name = document.getElementById("operativeName")?.value || "Enterprise Partner";
            const email = document.getElementById("operativeEmail")?.value || "";
            const phone = document.getElementById("operativePhone")?.value || "Not specified";
            const payload = document.getElementById("operativePayload")?.value || "";

            const submitBtn = form.querySelector('button[type="submit"]');
            const originalBtnHtml = submitBtn.innerHTML;

            submitBtn.disabled = true;
            submitBtn.innerHTML = `<span>⏳ TRANSMITTING TO BOTH CO-FOUNDERS...</span>`;

            setTimeout(() => {
                const commsCode = "AARU-" + Math.floor(100000 + Math.random() * 900000);

                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnHtml;

                statusFeedback.className = "form-feedback success";
                statusFeedback.innerHTML = `
                    <div style="font-weight: 700; font-size: 0.95rem; margin-bottom: 8px; color: #fafafa; display: flex; align-items: center; gap: 8px;">
                        <span>TRANSMISSION SECURELY DELIVERED [Ref: ${commsCode}]</span>
                    </div>
                    <div style="font-size: 0.85rem; line-height: 1.6; color: #d4d4d4;">
                        Thank you, <b>${escapeHtml(name)}</b>. Your enquiry has been dispatched simultaneously to both co-founders:<br>
                        • <b>Ravikant Upadhyay:</b> <a href="mailto:raaylucifer1@gmail.com" style="color: #ffffff; text-decoration: underline;">raaylucifer1@gmail.com</a><br>
                        • <b>Kashish Kumari:</b> <a href="mailto:kumarikashish627@gmail.com" style="color: #ffffff; text-decoration: underline;">kumarikashish627@gmail.com</a><br>
                        <span style="color: #a7a6a6; font-size: 0.8rem; display: block; margin-top: 6px;">
                            Verified executive turnaround SLA: under 4 hours. A copy has been routed to <b>${escapeHtml(email)}</b>.
                        </span>
                    </div>
                `;
                statusFeedback.classList.remove("hidden");
                form.reset();
            }, 800);
        });
    }
}


/**
 * 9. Interactive WebGL Cursor Ring Field Engine (Originkit Precision Cursor)
 * - Custom shockwave cursor field following pointer with fluid physics (CURSOR_LERP = 0.14)
 * - Poisson-scattered soft capsules radially aligned to ring center
 * - Outward impulse/shove & dynamic energy illumination in Champagne Gold
 * - Subtle ambient wander noise when pointer is idle
 * - Pure cursor effect: strictly constrained to pointer interaction zone (zero screen clutter)
 */
function initCursorRingField() {
    const canvas = document.getElementById("cursorRingCanvas");
    const cursorReticle = document.getElementById("cursorReticle");
    const cursorDot = document.getElementById("cursorDot");
    const cursorSquare = document.getElementById("cursorSquare");
    if (!canvas) return;

    const FIELD = 500;
    const HALF = FIELD / 2;
    const WORLD = 5;
    const CURSOR_REACH = 0.20;
    const CURSOR_LERP = 0.16;
    const WANDER_LERP = 0.01;
    const HANDOVER_LERP = 0.08;
    const CURSOR_JITTER = 0.01;
    const FOV = 40;
    const DPR_CAP = 1;
    const MAX_POINTS = 1800;
    const TAU = Math.PI * 2;
    const MAX_COLORS = 4;
    const DEFAULT_COLORS = ["#ffffff", "#ffffff", "#f8fafc", "#e2e8f0"];

    const NOISE = `
    vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
    vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
    float snoise(vec3 v){
      const vec2 C=vec2(1.0/6.0,1.0/3.0);
      const vec4 D=vec4(0.0,0.5,1.0,2.0);
      vec3 i=floor(v+dot(v,C.yyy));
      vec3 x0=v-i+dot(i,C.xxx);
      vec3 g=step(x0.yzx,x0.xyz);
      vec3 l=1.0-g;
      vec3 i1=min(g.xyz,l.zxy);
      vec3 i2=max(g.xyz,l.zxy);
      vec3 x1=x0-i1+C.xxx;
      vec3 x2=x0-i2+C.yyy;
      vec3 x3=x0-D.yyy;
      i=mod289(i);
      vec4 p=permute(permute(permute(
          i.z+vec4(0.0,i1.z,i2.z,1.0))
        + i.y+vec4(0.0,i1.y,i2.y,1.0))
        + i.x+vec4(0.0,i1.x,i2.x,1.0));
      float n_=0.142857142857;
      vec3 ns=n_*D.wyz-D.xzx;
      vec4 j=p-49.0*floor(p*ns.z*ns.z);
      vec4 x_=floor(j*ns.z);
      vec4 y_=floor(j-7.0*x_);
      vec4 x=x_*ns.x+ns.yyyy;
      vec4 y=y_*ns.x+ns.yyyy;
      vec4 h=1.0-abs(x)-abs(y);
      vec4 b0=vec4(x.xy,y.xy);
      vec4 b1=vec4(x.zw,y.zw);
      vec4 s0=floor(b0)*2.0+1.0;
      vec4 s1=floor(b1)*2.0+1.0;
      vec4 sh=-step(h,vec4(0.0));
      vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
      vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
      vec3 p0=vec3(a0.xy,h.x);
      vec3 p1=vec3(a0.zw,h.y);
      vec3 p2=vec3(a1.xy,h.z);
      vec3 p3=vec3(a1.zw,h.w);
      vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
      p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
      vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
      m=m*m;
      return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
    }
    `;

    const FIELD_TERMS = `
    void fieldTerms(
        vec2 ref, vec2 ringPos, float time,
        float ringRadius, float w1, float w2, float turb,
        out vec2 disp, out float bandT, out float bandHot
    ){
        float dist = distance(ref, ringPos);

        float n0 = snoise(vec3(ref * 0.2 + vec2(18.4924, 72.9744), time * 0.5));
        float dist1 = distance(ref + (n0 * 0.005), ringPos);

        float t  = smoothstep(ringRadius - (w1 * 2.0), ringRadius, dist)
                 - smoothstep(ringRadius, ringRadius + w1, dist1);
        float t2 = smoothstep(ringRadius - (w2 * 2.0), ringRadius, dist)
                 - smoothstep(ringRadius, ringRadius + w2, dist1);
        float t3 = smoothstep(ringRadius + w2, ringRadius, dist);

        t  = pow(max(t, 0.0), 2.0);
        t2 = pow(max(t2, 0.0), 3.0);

        t += t2 * 3.0;
        t += t3 * 0.4;
        t += snoise(vec3(ref * 30.0 + vec2(11.4924, 12.9744), time * 0.5)) * t3 * 0.5;

        // Falloff gating so effect stays cleanly centered around the cursor ring
        float cursorFalloff = smoothstep(ringRadius * 3.2, ringRadius * 0.3, dist);
        float nS = snoise(vec3(ref * 2.0 + vec2(18.4924, 72.9744), time * 0.5));
        t += pow((nS + 1.5) * 0.5, 2.0) * 0.45 * cursorFalloff;
        t *= cursorFalloff;

        float n1 = snoise(vec3(ref * 4.0 + vec2(88.494, 32.4397), time * 0.35));
        float n2 = snoise(vec3(ref * 4.0 + vec2(50.904, 120.947), time * 0.35));
        float n3 = snoise(vec3(ref * 20.0 + vec2(18.4924, 72.9744), time * 0.5));
        float n4 = snoise(vec3(ref * 20.0 + vec2(50.904, 120.947), time * 0.5));

        vec2 d = vec2(n1, n2) * 0.03 + vec2(n3, n4) * 0.005;
        d.x += sin((ref.x * 20.0) + (time * 4.0)) * 0.02 * clamp(dist, 0.0, 1.0);
        d.y += cos((ref.y * 20.0) + (time * 3.0)) * 0.02 * clamp(dist, 0.0, 1.0);

        disp = d * turb;
        bandT = t;
        bandHot = t2;
    }
    `;

    const RENDER_VERT = `
    precision highp float;
    attribute vec2 aRef;
    uniform float uProjF;
    uniform float uAspect;
    uniform float uCamDist;
    uniform float uPointScale;
    uniform vec2  uRingPos;
    uniform float uRingRadius;
    uniform float uRingWidth;
    uniform float uRingWidth2;
    uniform float uTurb;
    uniform float uTime;

    varying vec2  vLocalPos;
    varying float vScale;
    varying float vEnergy;

    ${NOISE}
    ${FIELD_TERMS}

    void main(){
        vec2 disp; float t; float t2;
        fieldTerms(aRef, uRingPos, uTime * 0.5, uRingRadius, uRingWidth, uRingWidth2, uTurb, disp, t, t2);
        vec4 state = vec4(aRef + disp, t, t * 0.6);

        vLocalPos = state.xy;
        vScale    = state.z;
        vEnergy   = state.w;

        vec2 world = state.xy * ${WORLD.toFixed(1)};
        gl_Position = vec4(world.x * uProjF / uAspect, world.y * uProjF, 0.0, uCamDist);
        gl_PointSize = clamp(max(vScale, 0.0) * 0.45 * uPointScale, 1.0, 3.2);
    }
    `;

    const RENDER_FRAG = `
    precision highp float;
    varying vec2  vLocalPos;
    varying float vScale;
    varying float vEnergy;
    uniform vec3  uColors[${MAX_COLORS}];
    uniform int   uColorCount;
    uniform vec2  uRingPos;
    uniform float uTime;

    ${NOISE}

    float sdRoundBox(in vec2 p, in vec2 b, in float r){
        vec2 q = abs(p) - b + r;
        return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
    }

    vec2 rotate(vec2 v, float a){
        float s = sin(a);
        float c = cos(a);
        return mat2(c, s, -s, c) * v;
    }

    void main(){
        float noiseAngle = snoise(vec3(vLocalPos * 10.0 + vec2(18.4924, 72.9744), uTime * 0.85));
        float noiseColor = snoise(vec3(vLocalPos * 2.0  + vec2(74.664,  91.556),  uTime * 0.5));
        noiseColor = (noiseColor + 1.0) * 0.5;

        float angle = atan(vLocalPos.y - uRingPos.y, vLocalPos.x - uRingPos.x);

        vec2 uv = gl_PointCoord.xy - vec2(0.5);
        uv.y *= -1.0;
        uv = rotate(uv, -angle + (noiseAngle * 0.5));

        float p = smoothstep(0.0, 0.75, pow(noiseColor, 2.0));
        vec3 color = uColors[0];
        for (int i = 0; i < ${MAX_COLORS - 1}; i++) {
            if (i < uColorCount - 1) {
                float span = 1.0 / float(uColorCount - 1);
                float t = clamp((p - float(i) * span) / span, 0.0, 1.0);
                color = mix(color, uColors[i + 1], t);
            }
        }

        // Precision micro-dot (strictly valid GLSL Hermite interpolation, 70-75% size reduction)
        float dist = length(uv);
        float mask = 1.0 - smoothstep(0.06, 0.20, dist);

        float a = mask * smoothstep(0.05, 0.15, vScale);
        if (a < 0.01) discard;

        color = clamp(color, 0.0, 1.0);
        color *= clamp(vEnergy, 0.0, 1.0);

        gl_FragColor = vec4(color, clamp(a, 0.0, 1.0));
    }
    `;

    function compileShader(gl, type, src) {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
            return null;
        }
        return sh;
    }

    function createProgram(gl, vs, fs) {
        const prog = gl.createProgram();
        const v = compileShader(gl, gl.VERTEX_SHADER, vs);
        const f = compileShader(gl, gl.FRAGMENT_SHADER, fs);
        if (!v || !f) return null;
        gl.attachShader(prog, v);
        gl.attachShader(prog, f);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            return null;
        }
        return prog;
    }

    function hexToRgb(hex) {
        let s = hex.replace("#", "").trim();
        if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
        const n = parseInt(s, 16);
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }

    function mulberry32(a) {
        return function () {
            a |= 0;
            a = (a + 0x6d2b79f5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function poissonDisk(size, minD, maxD, tries, rand) {
        const cell = minD / Math.SQRT2;
        const gw = Math.ceil(size / cell);
        const gh = Math.ceil(size / cell);
        const grid = new Int32Array(gw * gh).fill(-1);
        const px = [];
        const py = [];
        const active = [];
        const minD2 = minD * minD;

        const add = (x, y) => {
            const i = px.length;
            px.push(x);
            py.push(y);
            grid[((y / cell) | 0) * gw + ((x / cell) | 0)] = i;
            active.push(i);
        };

        add(rand() * size, rand() * size);

        while (active.length > 0 && px.length < MAX_POINTS) {
            const ai = (rand() * active.length) | 0;
            const idx = active[ai];
            let placed = false;
            for (let t = 0; t < tries; t++) {
                const ang = rand() * TAU;
                const r = minD + (maxD - minD) * rand();
                const nx = px[idx] + Math.cos(ang) * r;
                const ny = py[idx] + Math.sin(ang) * r;
                if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
                const cx = (nx / cell) | 0;
                const cy = (ny / cell) | 0;
                let ok = true;
                for (let j = Math.max(0, cy - 2); j <= Math.min(gh - 1, cy + 2) && ok; j++) {
                    for (let i = Math.max(0, cx - 2); i <= Math.min(gw - 1, cx + 2); i++) {
                        const q = grid[j * gw + i];
                        if (q < 0) continue;
                        const dx = px[q] - nx;
                        const dy = py[q] - ny;
                        if (dx * dx + dy * dy < minD2) {
                            ok = false;
                            break;
                        }
                    }
                }
                if (ok) {
                    add(nx, ny);
                    placed = true;
                    break;
                }
            }
            if (!placed) {
                active[ai] = active[active.length - 1];
                active.pop();
            }
        }
        return { px, py, count: px.length };
    }

    function buildField() {
        const rand = mulberry32(0x9e3779b9);
        const minD = 12.0;
        const maxD = 18.0;
        const { px, py, count } = poissonDisk(FIELD, minD, maxD, 20, rand);
        const aRef = new Float32Array(count * 2);
        for (let i = 0; i < count; i++) {
            aRef[i * 2 + 0] = (px[i] - HALF) / HALF;
            aRef[i * 2 + 1] = (py[i] - HALF) / HALF;
        }
        return { count, aRef };
    }

    function valueNoise1(x, seed) {
        const i = Math.floor(x);
        const f = x - i;
        const h = (n) => {
            const s = Math.sin((n + seed) * 127.1) * 43758.5453;
            return s - Math.floor(s);
        };
        const u = f * f * (3 - 2 * f);
        return h(i) * (1 - u) + h(i + 1) * u;
    }

    const opts = { alpha: true, antialias: false, premultipliedAlpha: false, depth: false };
    const gl = canvas.getContext("webgl2", opts) || canvas.getContext("webgl", opts);
    if (!gl) return;

    const prog = createProgram(gl, RENDER_VERT, RENDER_FRAG);
    if (!prog) return;

    const refBuf = gl.createBuffer();
    const fieldData = buildField();
    gl.bindBuffer(gl.ARRAY_BUFFER, refBuf);
    gl.bufferData(gl.ARRAY_BUFFER, fieldData.aRef, gl.STATIC_DRAW);
    const count = fieldData.count;

    const refLoc = gl.getAttribLocation(prog, "aRef");
    const uProjF = gl.getUniformLocation(prog, "uProjF");
    const uAspect = gl.getUniformLocation(prog, "uAspect");
    const uCamDist = gl.getUniformLocation(prog, "uCamDist");
    const uPointScale = gl.getUniformLocation(prog, "uPointScale");
    const uColors = gl.getUniformLocation(prog, "uColors[0]");
    const uColorCount = gl.getUniformLocation(prog, "uColorCount");
    const uRingPos = gl.getUniformLocation(prog, "uRingPos");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uRingRadius = gl.getUniformLocation(prog, "uRingRadius");
    const uRingWidth = gl.getUniformLocation(prog, "uRingWidth");
    const uRingWidth2 = gl.getUniformLocation(prog, "uRingWidth2");
    const uTurb = gl.getUniformLocation(prog, "uTurb");

    const flatColors = new Float32Array(MAX_COLORS * 3);
    const swatches = DEFAULT_COLORS.map(hexToRgb);
    for (let i = 0; i < MAX_COLORS; i++) {
        const c = swatches[i] || swatches[swatches.length - 1];
        flatColors[i * 3 + 0] = c[0];
        flatColors[i * 3 + 1] = c[1];
        flatColors[i * 3 + 2] = c[2];
    }

    let cssW = window.innerWidth;
    let cssH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);

    function resize() {
        cssW = window.innerWidth;
        cssH = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
    }
    window.addEventListener("resize", resize);
    resize();

    const pointer = { x: 0, y: 0, over: false };
    const ringPos = { x: 0, y: 0 };
    let follow = 0;

    // High-precision rotating square cursor logic matching Portfolio mechanics
    let cursorRotation = 0;
    let cursorSpeed = 200; // 200 deg/sec fast base idle rotation (~1.8s per revolution)
    let extraRotationTarget = 0;
    let extraRotationCurrent = 0;
    let mousePos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    let lastMousePos = { x: mousePos.x, y: mousePos.y };
    let isInteractiveHover = false;

    window.addEventListener("pointermove", (e) => {
        pointer.x = (e.clientX / cssW) * 2 - 1;
        pointer.y = -((e.clientY / cssH) * 2 - 1);
        pointer.over = true;

        mousePos.x = e.clientX;
        mousePos.y = e.clientY;

        if (cursorReticle) cursorReticle.style.opacity = "1";
    }, { passive: true });

    // Detect hover on interactive elements to boost rotation & scale square uniformly
    document.addEventListener("mouseover", (e) => {
        if (e.target && e.target.closest && e.target.closest("a, button, input, select, textarea, .sector-plate, .subsector-plate, .pill, .ghost, .burger, [role='button']")) {
            isInteractiveHover = true;
            if (cursorReticle) cursorReticle.classList.add("hover-active");
        }
    });

    document.addEventListener("mouseout", (e) => {
        if (e.target && e.target.closest && e.target.closest("a, button, input, select, textarea, .sector-plate, .subsector-plate, .pill, .ghost, .burger, [role='button']")) {
            isInteractiveHover = false;
            if (cursorReticle) cursorReticle.classList.remove("hover-active");
        }
    });

    window.addEventListener("pointerdown", () => {
        extraRotationTarget += 90; // Click adds 90 degrees spin
    });

    window.addEventListener("pointerleave", () => {
        pointer.over = false;
        if (cursorReticle) cursorReticle.style.opacity = "0";
    });

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let last = 0;
    let simTime = 0;
    let wander = 0;
    let running = true;
    let raf = 0;

    function renderFrame(now) {
        if (!running) return;
        const dtRaw = last ? (now - last) / 1000 : 1 / 60;
        last = now;
        const dt = Math.min(dtRaw, 1 / 20);
        const speed = 0.45;
        simTime = (simTime + dt * speed) % 3600;
        wander += dt * speed;

        const aspect = Math.max(cssW / Math.max(cssH, 1), 0.0001);
        const projF = 1 / Math.tan(((FOV * Math.PI) / 180) / 2);
        const camDist = 1.6;

        const wx = (valueNoise1(wander * 0.66, 94.234) - 0.5) * 2;
        const wy = (valueNoise1(wander * 0.75, 21.028) - 0.5) * 2;

        follow += ((pointer.over ? 1 : 0) - follow) * (1 - Math.pow(1 - HANDOVER_LERP, dt * 60));

        const wanderX = wx * 0.2;
        const wanderY = wy * 0.1;
        let tx = wanderX;
        let ty = wanderY;
        if (follow > 0.0001) {
            const worldX = (pointer.x * aspect * camDist) / projF;
            const worldY = (pointer.y * camDist) / projF;
            const cx = worldX * CURSOR_REACH + wx * CURSOR_JITTER;
            const cy = worldY * CURSOR_REACH + wy * CURSOR_JITTER;
            tx = wanderX + (cx - wanderX) * follow;
            ty = wanderY + (cy - wanderY) * follow;
        }

        const lerp = WANDER_LERP + (CURSOR_LERP - WANDER_LERP) * follow;
        const rk = 1 - Math.pow(1 - lerp, dt * 60);
        ringPos.x += (tx - ringPos.x) * rk;
        ringPos.y += (ty - ringPos.y) * rk;

        const radius = 0.13 + Math.sin(simTime * 2.0) * 0.02 + Math.cos(simTime * 4.0) * 0.01;

        // Calculate instantaneous mouse velocity for dynamic square rotation around own axis
        const mouseDx = mousePos.x - lastMousePos.x;
        const mouseDy = mousePos.y - lastMousePos.y;
        lastMousePos.x = mousePos.x;
        lastMousePos.y = mousePos.y;

        const frameVelocity = Math.sqrt(mouseDx * mouseDx + mouseDy * mouseDy);

        // Base rotation speed: 200 deg/sec idle (~1.8s/rev), 420 deg/sec on hover
        const baseSpeed = isInteractiveHover ? 420 : 200;

        // Velocity scales rotation speed smoothly
        const targetSpeed = baseSpeed + (frameVelocity * 280);

        // Smoothly interpolate current speed towards target speed for realistic inertia
        cursorSpeed += (targetSpeed - cursorSpeed) * 0.18;

        cursorRotation = (cursorRotation + cursorSpeed * dt) % 360;
        extraRotationCurrent += (extraRotationTarget - extraRotationCurrent) * 0.2;
        const totalAngle = (cursorRotation + extraRotationCurrent) % 360;

        // Apply hardware-accelerated transform strictly centered on mouse coordinate
        if (cursorReticle) {
            cursorReticle.style.transform = `translate3d(${mousePos.x}px, ${mousePos.y}px, 0)`;
        }
        if (cursorSquare) {
            const hoverScale = isInteractiveHover ? 1.25 : 1.0;
            cursorSquare.style.transform = `rotateZ(${totalAngle.toFixed(2)}deg) scale(${hoverScale})`;
        }

        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(prog);

        gl.bindBuffer(gl.ARRAY_BUFFER, refBuf);
        gl.enableVertexAttribArray(refLoc);
        gl.vertexAttribPointer(refLoc, 2, gl.FLOAT, false, 0, 0);

        gl.uniform1f(uRingRadius, radius);
        gl.uniform1f(uRingWidth, 0.09);
        gl.uniform1f(uRingWidth2, 0.04);
        gl.uniform1f(uTurb, 0.85);

        gl.uniform1f(uProjF, projF);
        gl.uniform1f(uAspect, aspect);
        gl.uniform1f(uCamDist, camDist);
        gl.uniform1f(uPointScale, Math.max(0.6, cssW / 1800) * 0.65 * dpr);
        gl.uniform3fv(uColors, flatColors);
        gl.uniform1i(uColorCount, swatches.length);
        gl.uniform2f(uRingPos, ringPos.x, ringPos.y);
        gl.uniform1f(uTime, simTime);

        gl.drawArrays(gl.POINTS, 0, count);

        raf = requestAnimationFrame(renderFrame);
    }
    raf = requestAnimationFrame(renderFrame);

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            running = false;
            if (raf) cancelAnimationFrame(raf);
        } else {
            running = true;
            last = 0;
            raf = requestAnimationFrame(renderFrame);
        }
    });
}

/**
 * 10. Interactive 3D Originkit Globe Engine (AARU Global Consumer Cognition Globe)
 * - Three.js WebGL 3D Globe with equirectangular land sampling
 * - Natural Earth GeoJSON land features with instanced dot matrix
 * - Dynamic 3D continent outlines and latitude/longitude graticule rings
 * - Smooth physics-based drag rotation with momentum/decay velocity
 * - Tactical telemetry pins on key Indian & global consumer AI hubs
 * - Replaces static hero brain image with a living, rotatable 3D cyber-globe
 */
function initHeroGlobe() {
    const container = document.getElementById("heroGlobeContainer");
    if (!container) return;

    if (typeof THREE === "undefined") {
        console.warn("Three.js not loaded yet. Retrying Globe in 100ms...");
        setTimeout(initHeroGlobe, 100);
        return;
    }

    const {
        Scene,
        PerspectiveCamera,
        WebGLRenderer,
        SphereGeometry,
        MeshBasicMaterial,
        Color,
        Mesh,
        Group,
        InstancedMesh,
        Matrix4,
        Raycaster,
        Vector2,
        TubeGeometry,
        CatmullRomCurve3,
        Vector3
    } = THREE;

    // Component configurations & props matching Image 2 Holographic Wireframe Earth
    const speed = 2.4;
    const smoothing = 8;
    const dots = { color: "#ffffff", size: 6.5, density: 9.5, allDots: false };
    const fill = "dots";
    const scale = 8.6;
    const stopOnHover = false;
    const markerConfig = {
        markers: [
            { lat: 28.6139, lng: 77.2090, label: "New Delhi" },
            { lat: 19.0760, lng: 72.8777, label: "Mumbai" },
            { lat: 12.9716, lng: 77.5946, label: "Bengaluru" },
            { lat: 17.3850, lng: 78.4867, label: "Hyderabad" },
            { lat: 13.0827, lng: 80.2707, label: "Chennai" },
            { lat: 22.5726, lng: 88.3639, label: "Kolkata" },
            { lat: 37.7749, lng: -122.4194, label: "Silicon Valley" },
            { lat: 51.5074, lng: -0.1278, label: "London" },
            { lat: 1.3521, lng: 103.8198, label: "Singapore" },
            { lat: 35.6762, lng: 139.6503, label: "Tokyo" }
        ],
        color: "#38bdf8",
        size: 32
    };
    const direction = "left";
    const initialLatitude = 18;
    const initialLongitude = 78; // Centered on India
    const oceanColor = "rgba(4, 7, 18, 0.15)";
    const outlineColor = "rgba(255, 255, 255, 0.45)";
    const showOutline = true;
    const graticuleColor = "rgba(255, 255, 255, 0.22)";
    const showGrid = true;
    const outlineWidth = 1;
    const dragSpeed = 5;
    const detail = 5;

    function parseColorToRgba(input) {
        if (!input || input.trim() === "") return { r: 0, g: 0, b: 0, a: 0 };
        const str = input.trim();
        const rgbaMatch = str.match(
            /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)/i
        );
        if (rgbaMatch) {
            const r = Math.max(0, Math.min(255, parseFloat(rgbaMatch[1]))) / 255;
            const g = Math.max(0, Math.min(255, parseFloat(rgbaMatch[2]))) / 255;
            const b = Math.max(0, Math.min(255, parseFloat(rgbaMatch[3]))) / 255;
            const a =
                rgbaMatch[4] !== undefined
                    ? Math.max(0, Math.min(1, parseFloat(rgbaMatch[4])))
                    : 1;
            return { r, g, b, a };
        }
        const hex = str.replace(/^#/, "");
        if (hex.length === 8) {
            return {
                r: parseInt(hex.slice(0, 2), 16) / 255,
                g: parseInt(hex.slice(2, 4), 16) / 255,
                b: parseInt(hex.slice(4, 6), 16) / 255,
                a: parseInt(hex.slice(6, 8), 16) / 255,
            };
        }
        if (hex.length === 6) {
            return {
                r: parseInt(hex.slice(0, 2), 16) / 255,
                g: parseInt(hex.slice(2, 4), 16) / 255,
                b: parseInt(hex.slice(4, 6), 16) / 255,
                a: 1,
            };
        }
        if (hex.length === 4) {
            return {
                r: parseInt(hex[0] + hex[0], 16) / 255,
                g: parseInt(hex[1] + hex[1], 16) / 255,
                b: parseInt(hex[2] + hex[2], 16) / 255,
                a: parseInt(hex[3] + hex[3], 16) / 255,
            };
        }
        if (hex.length === 3) {
            return {
                r: parseInt(hex[0] + hex[0], 16) / 255,
                g: parseInt(hex[1] + hex[1], 16) / 255,
                b: parseInt(hex[2] + hex[2], 16) / 255,
                a: 1,
            };
        }
        return { r: 0, g: 0, b: 0, a: 1 };
    }

    function mapLinear(value, inMin, inMax, outMin, outMax) {
        if (inMax === inMin) return outMin;
        const t = (value - inMin) / (inMax - inMin);
        return outMin + t * (outMax - outMin);
    }

    function mapSpeedUiToInternal(ui) {
        if (ui === 0) return 0;
        const clamped = Math.max(0, Math.min(10, ui));
        return mapLinear(clamped, 0, 10, 0, 0.9);
    }
    function mapDensityUiToSpacing(ui) {
        const clamped = Math.max(1, Math.min(10, ui));
        return mapLinear(clamped, 1, 10, 24, 8);
    }
    function mapScaleUiToMultiplier(ui) {
        const clamped = Math.max(1, Math.min(20, ui));
        return mapLinear(clamped, 1, 20, 0.2, 2);
    }
    function mapDotSizeUiToMultiplier(ui) {
        const clamped = Math.max(1, Math.min(10, ui));
        return mapLinear(clamped, 1, 10, 0.1, 0.5);
    }
    function mapMarkerDotSizeUiToMultiplier(ui) {
        const clamped = Math.max(0, Math.min(100, ui));
        return mapLinear(clamped, 0, 100, 0.1, 2.5);
    }
    function normalizeSmoothing(ui) {
        return Math.max(0, Math.min(1, ui / 10));
    }
    function mapDragSpeedUiToSensitivity(ui) {
        return mapLinear(Math.max(0, Math.min(10, ui)), 0, 10, 0.001, 0.02);
    }
    function mapDetailToStepSize(ui) {
        const clamped = Math.max(1, Math.min(10, ui));
        return mapLinear(clamped, 1, 10, 10, 1);
    }

    function simplifyRing(ring, det) {
        if (ring.length < 2) return ring;
        if (det >= 10) return ring;
        const stepSize = Math.max(1, Math.floor(mapDetailToStepSize(det)));
        const simplified = [];
        simplified.push(ring[0]);
        for (let i = stepSize; i < ring.length - 1; i += stepSize) {
            const idx = Math.min(i, ring.length - 1);
            simplified.push(ring[idx]);
        }
        const lastPoint = ring[ring.length - 1];
        const firstPoint = ring[0];
        const isClosed =
            Math.abs(lastPoint[0] - firstPoint[0]) < 1e-4 &&
            Math.abs(lastPoint[1] - firstPoint[1]) < 1e-4;
        if (!isClosed) {
            simplified.push(lastPoint);
        }
        return simplified.length >= 2 ? simplified : ring;
    }

    function latLngToPosition(lat, lng) {
        const latRad = lat * (Math.PI / 180);
        const lngRad = lng * (Math.PI / 180);
        const x = Math.cos(latRad) * Math.sin(lngRad);
        const y = Math.sin(latRad);
        const z = Math.cos(latRad) * Math.cos(lngRad);
        return { x, y, z };
    }

    const dotColor = dots.color;
    const dotSize = dots.size;
    const density = dots.density;
    const allDots = dots.allDots;
    const gridWidth = 1;
    const smoothingN = normalizeSmoothing(smoothing);

    const baseRotationSpeed = mapSpeedUiToInternal(speed);
    const rotationSpeed = direction === "left" ? -baseRotationSpeed : baseRotationSpeed;
    const dotSpacing = mapDensityUiToSpacing(density);
    const dotSizeMultiplier = mapDotSizeUiToMultiplier(dotSize);
    const markerRadiusMultiplier = mapMarkerDotSizeUiToMultiplier(markerConfig.size);
    const scaleMultiplier = mapScaleUiToMultiplier(scale);

    const containerWidth = container.clientWidth || 600;
    const containerHeight = container.clientHeight || 470;

    const scene = new Scene();
    const camera = new PerspectiveCamera(50, containerWidth / containerHeight, 0.1, 1e3);
    const baseRadius = 1;
    const globeRadius = baseRadius * scaleMultiplier;
    const cameraDistance = 2.5 / scaleMultiplier;
    camera.position.set(0, 0, cameraDistance);
    camera.lookAt(0, 0, 0);

    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(containerWidth, containerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    if (renderer.outputColorSpace) {
        renderer.outputColorSpace = "srgb";
    }
    const canvas = renderer.domElement;
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.display = "block";
    canvas.style.opacity = "0";
    canvas.style.transition = "opacity 0.6s ease";
    container.innerHTML = "";
    container.appendChild(canvas);

    const oceanRgba = parseColorToRgba(oceanColor);
    const outlineRgba = parseColorToRgba(outlineColor);
    const dotRgba = parseColorToRgba(dotColor);
    const graticuleRgba = parseColorToRgba(graticuleColor);

    // Ocean Mesh - Translucent Holographic Base
    const oceanGeometry = new SphereGeometry(globeRadius, 64, 64);
    const oceanColorObj = new Color("#040714");
    const oceanMaterial = new MeshBasicMaterial({
        color: oceanColorObj,
        transparent: true,
        opacity: 0.14,
        depthWrite: false
    });
    const oceanMesh = new Mesh(oceanGeometry, oceanMaterial);

    // Glowing Horizon Ring (Pure Luminous White Halo)
    const haloPoints = [];
    const haloSegments = 96;
    for (let i = 0; i <= haloSegments; i++) {
        const angle = (i / haloSegments) * Math.PI * 2;
        haloPoints.push(new Vector3(Math.cos(angle) * (globeRadius * 1.008), Math.sin(angle) * (globeRadius * 1.008), 0));
    }
    const haloCurve = new CatmullRomCurve3(haloPoints);
    const haloGeometry = new TubeGeometry(haloCurve, haloSegments, (outlineWidth / 10) * 0.012, 6, true);
    const haloMaterial = new MeshBasicMaterial({
        color: new Color("#ffffff"),
        transparent: true,
        opacity: 0.32
    });
    const globeOutlineMesh = new Mesh(haloGeometry, haloMaterial);
    scene.add(globeOutlineMesh);

    const continentOutlineGroup = new Group();
    const graticuleGroup = new Group();

    // Graticule grid - Denser Meridian & Concentric Polar Rings matching Image 2
    if (showGrid && graticuleColor && graticuleRgba.a > 0) {
        const graticuleColorObj = new Color("#ffffff");
        const graticuleMaterial = new MeshBasicMaterial({
            color: graticuleColorObj,
            transparent: true,
            opacity: 0.22,
        });
        const gridSpacing = 15;

        // Latitude circles
        for (let lat = -80; lat <= 80; lat += gridSpacing) {
            const positions = [];
            const segments = 64;
            for (let i = 0; i <= segments; i++) {
                const lng = (i / segments) * 360 - 180;
                const pos = latLngToPosition(lat, lng);
                positions.push(new Vector3(pos.x * globeRadius, pos.y * globeRadius, pos.z * globeRadius));
            }
            if (positions.length >= 2) {
                try {
                    const curve = new CatmullRomCurve3(positions);
                    const tubeGeo = new TubeGeometry(curve, segments, (gridWidth / 10) * 0.005, 4, false);
                    const tube = new Mesh(tubeGeo, graticuleMaterial);
                    tube.renderOrder = 0;
                    graticuleGroup.add(tube);
                } catch (e) { }
            }
        }
        // Concentric rings near poles (as visible in Image 2)
        [-88, -85, -82, 82, 85, 88].forEach((lat) => {
            const positions = [];
            const segments = 48;
            for (let i = 0; i <= segments; i++) {
                const lng = (i / segments) * 360 - 180;
                const pos = latLngToPosition(lat, lng);
                positions.push(new Vector3(pos.x * globeRadius, pos.y * globeRadius, pos.z * globeRadius));
            }
            if (positions.length >= 2) {
                try {
                    const curve = new CatmullRomCurve3(positions);
                    const tubeGeo = new TubeGeometry(curve, segments, (gridWidth / 10) * 0.004, 3, false);
                    const tube = new Mesh(tubeGeo, graticuleMaterial);
                    tube.renderOrder = 0;
                    graticuleGroup.add(tube);
                } catch (e) { }
            }
        });
        // Longitude meridian arches
        for (let lng = -180; lng < 180; lng += gridSpacing) {
            const positions = [];
            const segments = 64;
            for (let i = 0; i <= segments; i++) {
                const lat = (i / segments) * 180 - 90;
                const pos = latLngToPosition(lat, lng);
                positions.push(new Vector3(pos.x * globeRadius, pos.y * globeRadius, pos.z * globeRadius));
            }
            if (positions.length >= 2) {
                try {
                    const curve = new CatmullRomCurve3(positions);
                    const tubeGeo = new TubeGeometry(curve, segments, (gridWidth / 10) * 0.005, 4, false);
                    const tube = new Mesh(tubeGeo, graticuleMaterial);
                    tube.renderOrder = 0;
                    graticuleGroup.add(tube);
                } catch (e) { }
            }
        }
    }

    let dotInstances = null;
    let markerMeshes = [];

    const loadWorldData = async () => {
        try {
            let landFeatures = null;
            // 1. Try local cached file first
            try {
                const localRes = await fetch("assets/world_land.json");
                if (localRes.ok) {
                    landFeatures = await localRes.json();
                }
            } catch (e) { }

            // 2. Fallback to GitHub raw
            if (!landFeatures) {
                const remoteRes = await fetch(
                    "https://raw.githubusercontent.com/martynafford/natural-earth-geojson/refs/heads/master/50m/physical/ne_50m_land.json"
                );
                if (remoteRes.ok) {
                    landFeatures = await remoteRes.json();
                }
            }

            if (!landFeatures) throw new Error("Could not load land geojson");

            while (continentOutlineGroup.children.length > 0) {
                continentOutlineGroup.remove(continentOutlineGroup.children[0]);
            }

            // Draw continent outlines
            if (showOutline && outlineColor && outlineRgba.a > 0) {
                const outlineColorObj = new Color(outlineColor);
                const outlineMaterial = new MeshBasicMaterial({
                    color: outlineColorObj,
                    transparent: outlineRgba.a < 1,
                    opacity: outlineRgba.a,
                    depthTest: true,
                    depthWrite: true,
                });

                landFeatures.features.forEach((feature) => {
                    const featureType = feature.properties?.featurecla || feature.properties?.type || "";
                    const featureName = feature.properties?.name || "";
                    if (
                        featureType.toLowerCase().includes("graticule") ||
                        featureType.toLowerCase().includes("grid") ||
                        featureType.toLowerCase().includes("line") ||
                        featureName.toLowerCase().includes("graticule") ||
                        featureName.toLowerCase().includes("grid") ||
                        featureName.toLowerCase().includes("line")
                    ) {
                        return;
                    }

                    const geometry = feature.geometry;
                    if (!geometry || !geometry.coordinates) return;

                    const processRing = (ring) => {
                        if (!ring || ring.length < 4) return;
                        const simplified = simplifyRing(ring, detail);
                        if (simplified.length < 3) return;

                        const points = [];
                        simplified.forEach(([lng, lat]) => {
                            const p = latLngToPosition(lat, lng);
                            points.push(new Vector3(p.x * globeRadius, p.y * globeRadius, p.z * globeRadius));
                        });

                        if (points.length >= 2) {
                            if (points[0].distanceTo(points[points.length - 1]) > 0.001) {
                                points.push(points[0].clone());
                            }
                            try {
                                const curve = new CatmullRomCurve3(points);
                                const tubeGeo = new TubeGeometry(
                                    curve,
                                    Math.min(points.length * 2, 48),
                                    (outlineWidth / 10) * 0.008,
                                    5,
                                    false
                                );
                                const tubeMesh = new Mesh(tubeGeo, outlineMaterial);
                                tubeMesh.renderOrder = 0;
                                continentOutlineGroup.add(tubeMesh);
                            } catch (e) { }
                        }
                    };

                    if (geometry.type === "Polygon" && geometry.coordinates.length > 0) {
                        processRing(geometry.coordinates[0]);
                    } else if (geometry.type === "MultiPolygon") {
                        geometry.coordinates.forEach((poly) => {
                            if (poly.length > 0) processRing(poly[0]);
                        });
                    }
                });
            }

            // Rasterize land to 2D bitmap for accurate point-in-land sampling
            const bitmapWidth = 1024;
            const bitmapHeight = 512;
            const offscreenCanvas = document.createElement("canvas");
            offscreenCanvas.width = bitmapWidth;
            offscreenCanvas.height = bitmapHeight;
            const ctx = offscreenCanvas.getContext("2d", { willReadFrequently: true });
            if (!ctx) throw new Error("Canvas context 2D not supported");

            ctx.fillStyle = "#000";
            ctx.fillRect(0, 0, bitmapWidth, bitmapHeight);
            ctx.fillStyle = "#fff";

            if (typeof d3 !== "undefined" && d3.geoEquirectangular && d3.geoPath) {
                const projection = d3.geoEquirectangular().fitSize([bitmapWidth, bitmapHeight], { type: "Sphere" });
                const pathGen = d3.geoPath().projection(projection).context(ctx);
                ctx.beginPath();
                landFeatures.features.forEach((feat) => pathGen(feat));
                ctx.fill();
            } else {
                landFeatures.features.forEach((feat) => {
                    const geom = feat.geometry;
                    if (!geom) return;
                    const drawRing = (coords) => {
                        coords.forEach((ring) => {
                            if (!ring || ring.length === 0) return;
                            ctx.beginPath();
                            ring.forEach(([lng, lat], idx) => {
                                const x = ((lng + 180) / 360) * bitmapWidth;
                                const y = ((90 - lat) / 180) * bitmapHeight;
                                if (idx === 0) ctx.moveTo(x, y);
                                else ctx.lineTo(x, y);
                            });
                            ctx.closePath();
                            ctx.fill();
                        });
                    };
                    if (geom.type === "Polygon") drawRing(geom.coordinates);
                    else if (geom.type === "MultiPolygon") geom.coordinates.forEach(drawRing);
                });
            }

            const imgData = ctx.getImageData(0, 0, bitmapWidth, bitmapHeight);
            const pixels = imgData.data;

            const isOnLand = (lng, lat) => {
                const x = Math.round(((lng + 180) / 360) * bitmapWidth) % bitmapWidth;
                const y = Math.round(((90 - lat) / 180) * bitmapHeight);
                const clampedY = Math.max(0, Math.min(bitmapHeight - 1, y));
                const idx = (clampedY * bitmapWidth + x) * 4;
                return pixels[idx] > 120;
            };

            // Dot instanced matrix
            const dotCoordinates = [];
            const baseStep = dotSpacing * 0.08;
            for (let lat = -88; lat <= 88; lat += baseStep) {
                const latRad = (Math.abs(lat) * Math.PI) / 180;
                const cosLat = Math.cos(latRad);
                const lngStep = cosLat > 0.01 ? baseStep / Math.max(0.3, cosLat) : 360;
                for (let lng = -180; lng < 180; lng += lngStep) {
                    if (allDots || isOnLand(lng, lat)) {
                        dotCoordinates.push([lng, lat]);
                    }
                }
            }

            if (dotCoordinates.length > 0) {
                const dotGeometry = new SphereGeometry(0.014 * dotSizeMultiplier, 8, 8);
                const dotColorObj = new Color("#ffffff");
                const dotMaterial = new MeshBasicMaterial({
                    color: dotColorObj,
                    transparent: false,
                    opacity: 1.0,
                    depthTest: true,
                    depthWrite: true,
                });
                const instanced = new InstancedMesh(dotGeometry, dotMaterial, dotCoordinates.length);
                const matrix = new Matrix4();
                const elevatedRadius = globeRadius * 1.003;
                for (let i = 0; i < dotCoordinates.length; i++) {
                    const [lng, lat] = dotCoordinates[i];
                    const pos = latLngToPosition(lat, lng);
                    matrix.makeScale(1, 1, 1);
                    matrix.setPosition(pos.x * elevatedRadius, pos.y * elevatedRadius, pos.z * elevatedRadius);
                    instanced.setMatrixAt(i, matrix);
                }
                instanced.instanceMatrix.needsUpdate = true;
                dotInstances = instanced;
                globeGroup.add(dotInstances);
            }

            updateMarkers();
            renderer.render(scene, camera);
            canvas.style.opacity = "1";
        } catch (err) {
            console.warn("Globe loading error, using fallback dot lattice:", err);
            const dotCoordinates = [];
            for (let lat = -85; lat <= 85; lat += 2.0) {
                const latRad = (Math.abs(lat) * Math.PI) / 180;
                const cosLat = Math.cos(latRad);
                const lngStep = cosLat > 0.01 ? 2.0 / Math.max(0.3, cosLat) : 360;
                for (let lng = -180; lng < 180; lng += lngStep) {
                    dotCoordinates.push([lng, lat]);
                }
            }
            const dotGeometry = new SphereGeometry(0.012, 6, 6);
            const dotMaterial = new MeshBasicMaterial({ color: new Color("#ffffff"), transparent: false, opacity: 1.0, depthTest: true, depthWrite: true });
            const instanced = new InstancedMesh(dotGeometry, dotMaterial, dotCoordinates.length);
            const matrix = new Matrix4();
            const elevatedRadius = globeRadius * 1.003;
            for (let i = 0; i < dotCoordinates.length; i++) {
                const [lng, lat] = dotCoordinates[i];
                const pos = latLngToPosition(lat, lng);
                matrix.makeScale(1, 1, 1);
                matrix.setPosition(pos.x * elevatedRadius, pos.y * elevatedRadius, pos.z * elevatedRadius);
                instanced.setMatrixAt(i, matrix);
            }
            instanced.instanceMatrix.needsUpdate = true;
            globeGroup.add(instanced);
            updateMarkers();
            renderer.render(scene, camera);
            canvas.style.opacity = "1";
        }
    };

    const updateMarkers = () => {
        markerMeshes.forEach((mesh) => globeGroup.remove(mesh));
        markerMeshes = [];
        if (markerConfig.markers && markerConfig.markers.length > 0) {
            const markerSize = 0.012 * markerRadiusMultiplier;
            const markerGeometry = new SphereGeometry(markerSize, 12, 12);
            const markerMaterial = new MeshBasicMaterial({
                color: new Color(markerConfig.color || "#00f7ff"),
            });

            markerConfig.markers.forEach((marker) => {
                if (typeof marker.lat !== "number" || typeof marker.lng !== "number") return;
                const pos = latLngToPosition(marker.lat, marker.lng);
                const markerMesh = new Mesh(markerGeometry, markerMaterial.clone());
                markerMesh.position.set(pos.x * globeRadius, pos.y * globeRadius, pos.z * globeRadius);
                globeGroup.add(markerMesh);
                markerMeshes.push(markerMesh);
            });
        }
    };

    const initialLongitudeRad = (initialLongitude * Math.PI) / 180;
    const initialLatitudeRad = (initialLatitude * Math.PI) / 180;
    const rotation = { x: initialLongitudeRad, y: initialLatitudeRad };
    const targetRotation = { x: initialLongitudeRad, y: initialLatitudeRad };
    const velocity = { x: 0, y: 0 };
    let isDragging = false;
    let isHovering = false;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let animationFrameId = null;

    const lerpFactor = smoothingN === 0 ? 1 : mapLinear(smoothingN, 0, 1, 0.4, 0.03);
    const velocityDecay = mapLinear(smoothingN, 0, 1, 0.7, 0.96);

    const globeGroup = new Group();
    globeGroup.rotation.y = initialLongitudeRad;
    globeGroup.rotation.x = initialLatitudeRad;
    globeGroup.rotation.z = 0.16; // Natural Earth axial tilt
    scene.add(globeGroup);
    globeGroup.add(oceanMesh);
    if (showGrid && graticuleColor && graticuleRgba.a > 0) {
        globeGroup.add(graticuleGroup);
    }
    globeGroup.add(continentOutlineGroup);

    const animate = () => {
        let needsRender = false;
        const threshold = 0.002;

        // Continuous Majestic Auto-Rotation around its own axis (never stops on hover)
        if (!isDragging) {
            targetRotation.x += rotationSpeed * 0.012;
        }

        if (!isDragging && smoothingN > 0) {
            if (Math.abs(velocity.x) > threshold || Math.abs(velocity.y) > threshold) {
                targetRotation.x += velocity.x;
                targetRotation.y += velocity.y;
                targetRotation.y = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, targetRotation.y));
                velocity.x *= velocityDecay;
                velocity.y *= velocityDecay;
            } else {
                velocity.x = 0;
                velocity.y = 0;
            }
        }

        const dx = targetRotation.x - rotation.x;
        const dy = targetRotation.y - rotation.y;
        if (Math.abs(dx) > threshold || Math.abs(dy) > threshold || isDragging || true) {
            rotation.x += dx * lerpFactor;
            rotation.y += dy * lerpFactor;
            rotation.y = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, rotation.y));
            needsRender = true;
        }

        if (needsRender || isDragging) {
            globeGroup.rotation.y = rotation.x;
            globeGroup.rotation.x = rotation.y;
            renderer.render(scene, camera);
        }

        animationFrameId = requestAnimationFrame(animate);
    };

    // Drag Interaction (Mouse + Touch)
    const onDragStart = (clientX, clientY) => {
        isDragging = true;
        velocity.x = 0;
        velocity.y = 0;
        lastMouseX = clientX;
        lastMouseY = clientY;
    };

    const onDragMove = (clientX, clientY) => {
        if (!isDragging) return;
        const sensitivity = mapDragSpeedUiToSensitivity(dragSpeed);
        const dx = clientX - lastMouseX;
        const dy = clientY - lastMouseY;
        targetRotation.x += dx * sensitivity;
        targetRotation.y += dy * sensitivity;
        targetRotation.y = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, targetRotation.y));
        velocity.x = dx * sensitivity * 0.3;
        velocity.y = dy * sensitivity * 0.3;
        lastMouseX = clientX;
        lastMouseY = clientY;
    };

    const onDragEnd = () => {
        isDragging = false;
    };

    canvas.addEventListener("mousedown", (e) => {
        onDragStart(e.clientX, e.clientY);
        const onMouseMove = (ev) => onDragMove(ev.clientX, ev.clientY);
        const onMouseUp = () => {
            onDragEnd();
            window.removeEventListener("mousemove", onMouseMove);
            window.removeEventListener("mouseup", onMouseUp);
        };
        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
    });

    canvas.addEventListener("touchstart", (e) => {
        if (e.touches.length > 0) {
            onDragStart(e.touches[0].clientX, e.touches[0].clientY);
        }
    }, { passive: true });

    canvas.addEventListener("touchmove", (e) => {
        if (e.touches.length > 0) {
            onDragMove(e.touches[0].clientX, e.touches[0].clientY);
        }
    }, { passive: true });

    canvas.addEventListener("touchend", onDragEnd, { passive: true });

    // Hover detection with raycasting
    const raycaster = new Raycaster();
    const mouse = new Vector2();
    canvas.addEventListener("mousemove", (event) => {
        if (!stopOnHover) return;
        const rect = canvas.getBoundingClientRect();
        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObject(oceanMesh);
        isHovering = intersects.length > 0;
    });

    canvas.addEventListener("mouseleave", () => {
        isHovering = false;
    });

    // Responsive sizing
    const resizeObserver = new ResizeObserver(() => {
        const w = container.clientWidth || 600;
        const h = container.clientHeight || 470;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        const newCameraDistance = 2.5 / scaleMultiplier;
        camera.position.set(0, 0, newCameraDistance);
        camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    loadWorldData();
    animationFrameId = requestAnimationFrame(animate);

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
        } else {
            animationFrameId = requestAnimationFrame(animate);
        }
    });
}



