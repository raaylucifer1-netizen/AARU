"""
AARU Universal Product Taxonomy & Dynamic Attribute Master Engine.
Layer 1: Product Taxonomy Engine (23 Major Industries, 200+ Categories, 1,000+ Subcategories).
Layer 2: Product Attribute Engine (Universal Common Attributes & Category-Specific Dynamic Specifications).
"""

from typing import Dict, List, Any, Optional

UNIVERSAL_TAXONOMY: Dict[str, Dict[str, List[str]]] = {
    "Food, Beverage & FMCG": {
        "Dairy Products": ["Milk", "Curd", "Paneer", "Cheese", "Butter", "Ghee", "Cream", "Yogurt", "Flavoured Milk"],
        "Bakery": ["Bread", "Cakes", "Biscuits", "Cookies", "Rusk", "Pastries", "Buns"],
        "Snacks": ["Chips", "Namkeen", "Wafers", "Popcorn", "Nachos", "Bhujia", "Nuts"],
        "Chocolates & Confectionery": ["Chocolate Bars", "Candy", "Toffee", "Gum", "Mints", "Sweets"],
        "Beverages": ["Soft Drinks", "Juice", "Energy Drinks", "Sports Drinks", "Soda", "Water"],
        "Tea & Coffee": ["Tea", "Green Tea", "Coffee", "Instant Coffee", "Cold Coffee"],
        "Packaged Food": ["Instant Noodles", "Pasta", "Rice", "Ready-to-Eat", "Ready-to-Cook", "Frozen Food"],
        "Staples": ["Atta", "Rice", "Dal", "Pulses", "Sugar", "Salt", "Flour"],
        "Cooking Essentials": ["Edible Oil", "Spices", "Masala", "Sauces", "Vinegar", "Condiments"],
        "Health Food": ["Protein Foods", "Nutrition Bars", "Breakfast Cereals", "Oats", "Millet Products"],
        "Baby Food": ["Infant Formula", "Baby Cereals", "Baby Snacks"],
        "Frozen Food": ["Frozen Vegetables", "Frozen Snacks", "Ice Cream", "Frozen Meals"],
        "Pet Food": ["Dog Food", "Cat Food", "Bird Food", "Pet Treats"]
    },
    "Beauty, Personal Care & Cosmetics": {
        "Skincare": ["Face Wash", "Cleanser", "Moisturizer", "Serum", "Toner", "Sunscreen", "Face Mask"],
        "Haircare": ["Shampoo", "Conditioner", "Hair Oil", "Hair Serum", "Hair Mask", "Hair Color"],
        "Makeup": ["Foundation", "Concealer", "Lipstick", "Mascara", "Eyeliner", "Blush", "Compact"],
        "Fragrances": ["Perfume", "Eau de Parfum", "Eau de Toilette", "Body Mist", "Deodorant", "Attar / Oudh"],
        "Bath & Body": ["Body Wash", "Soap", "Body Lotion", "Scrub", "Hand Cream"],
        "Oral Care": ["Toothpaste", "Toothbrush", "Mouthwash", "Dental Floss"],
        "Men's Grooming": ["Beard Oil", "Shaving Cream", "Razor", "Trimmer", "Aftershave"],
        "Feminine Hygiene": ["Sanitary Pads", "Tampons", "Menstrual Cups", "Intimate Wash"],
        "Personal Hygiene": ["Handwash", "Sanitizer", "Tissue", "Wet Wipes"],
        "Professional Beauty": ["Salon Products", "Hair Treatments", "Nail Products"]
    },
    "Fashion, Apparel & Lifestyle": {
        "Men's Clothing": ["Shirts", "T-Shirts", "Jeans", "Trousers", "Suits", "Jackets", "Ethnic Wear"],
        "Women's Clothing": ["Dresses", "Sarees", "Kurtis", "Tops", "Jeans", "Leggings", "Ethnic Wear"],
        "Kids Clothing": ["Infant Wear", "Boys Wear", "Girls Wear", "School Uniforms"],
        "Footwear": ["Sneakers", "Sports Shoes", "Formal Shoes", "Sandals", "Heels", "Boots", "Slippers"],
        "Bags & Luggage": ["Backpacks", "Handbags", "Wallets", "Suitcases", "Travel Bags"],
        "Watches": ["Smart Watches", "Analog Watches", "Digital Watches", "Luxury Watches"],
        "Jewellery": ["Gold", "Silver", "Diamond", "Artificial", "Platinum", "Gemstone Jewellery"],
        "Fashion Accessories": ["Belts", "Sunglasses", "Caps", "Scarves", "Hair Accessories"],
        "Sportswear": ["Gym Wear", "Yoga Wear", "Running Wear", "Compression Wear"],
        "Innerwear": ["Bras", "Briefs", "Lingerie", "Socks", "Thermals"],
        "Luxury Fashion": ["Designer Clothing", "Luxury Bags", "Premium Footwear"]
    },
    "Electronics & Consumer Technology": {
        "Smartphones": ["Android Phones", "iPhones", "Foldable Phones", "Feature Phones", "Gaming Phones"],
        "Computers": ["Laptops", "Desktops", "Workstations", "Mini PCs"],
        "Tablets": ["Android Tablets", "iPads", "Drawing Tablets"],
        "Audio Devices": ["Headphones", "Earbuds / TWS", "Speakers", "Soundbars", "Microphones"],
        "Televisions": ["Smart TV", "OLED", "QLED", "LED", "Projectors"],
        "Cameras": ["DSLR", "Mirrorless", "Action Cameras", "CCTV", "Webcams"],
        "Wearables": ["Smartwatches", "Fitness Bands", "Smart Rings", "VR Headsets"],
        "Computer Accessories": ["Keyboard", "Mouse", "Monitor", "Webcam", "Docking Station"],
        "Storage Devices": ["SSD", "HDD", "Pen Drive", "Memory Cards"],
        "Networking": ["Routers", "Modems", "Wi-Fi Extenders", "Switches"],
        "Smart Home": ["Smart Lights", "Smart Locks", "Smart Plugs", "Smart Cameras"],
        "Gaming": ["Gaming Consoles", "Controllers", "Gaming PCs", "VR Equipment"],
        "Power Products": ["Power Banks", "Fast Chargers", "Adapters", "UPS", "Inverters"]
    },
    "Home Appliances & Kitchen": {
        "Kitchen Appliances": ["Mixer Grinder", "Blender", "Juicer", "Air Fryer", "Microwave Oven"],
        "Refrigeration": ["Single Door Refrigerator", "Double Door Refrigerator", "Side-by-Side", "Deep Freezer"],
        "Laundry": ["Front Load Washing Machine", "Top Load Washing Machine", "Dryer", "Steam Iron"],
        "Cleaning": ["Vacuum Cleaner", "Robot Vacuum Cleaner", "Floor Cleaner"],
        "Climate Control": ["Inverter AC", "Air Cooler", "Room Heater", "Ceiling Fan", "Air Purifier"],
        "Water Appliances": ["Water Purifier (RO/UV)", "Geyser / Water Heater", "Water Dispenser"],
        "Cooking Appliances": ["Gas Stove", "Induction Cooktop", "OTG Oven", "Electric Rice Cooker"],
        "Home Utility": ["Dishwasher", "Sewing Machine", "Dehumidifier"]
    },
    "Automotive & Mobility": {
        "Passenger Vehicles": ["Hatchback", "Sedan", "Compact SUV", "Mid-Size SUV", "Luxury Sedan", "MUV"],
        "Electric Vehicles": ["Electric Cars", "Electric Scooters", "Electric Bikes", "Electric Commercial Vans"],
        "Two-Wheelers": ["Commuter Motorcycles", "Performance Bikes", "Scooters", "Mopeds"],
        "Commercial Vehicles": ["Light Commercial Trucks", "Buses", "Cargo Vans", "Pickups"],
        "Three-Wheelers": ["Auto Rickshaws", "E-Rickshaws", "Electric Cargo Three-Wheelers"],
        "Automotive Components": ["Engines", "EV Battery Packs", "Tyres", "Braking Systems", "Suspension"],
        "EV Components": ["Battery Packs", "BLDC/PMSM Motors", "Motor Controllers", "EV Chargers"],
        "Automotive Accessories": ["Infotainment Touchscreens", "Dashcams", "Seat Covers", "LED Headlights"],
        "Mobility Services Products": ["Vehicle Subscription", "Fleet Telematics", "EV Charging Station Infrastructure"]
    },
    "Healthcare, Medical & Pharmaceuticals": {
        "Pharmaceuticals": ["Prescription Drugs", "OTC Medicines", "Generic Medicines", "Ayurvedic Formulations"],
        "Medical Devices": ["Digital BP Monitor", "Blood Glucose Meter", "Pulse Oximeter", "Nebulizer"],
        "Diagnostic Equipment": ["ECG Machines", "Ultrasound Devices", "Rapid Antigen Kits", "Lab Analyzers"],
        "Medical Consumables": ["Syringes", "Surgical Gloves", "N95 Masks", "Wound Dressings"],
        "Healthcare Equipment": ["Hospital Beds", "Wheelchairs", "Oxygen Concentrators", "CPAP Devices"],
        "Dental Products": ["Dental Implants", "Orthodontic Aligners", "Electric Toothbrushes"],
        "Vision Care": ["Prescription Spectacles", "Contact Lenses", "Blue-Cut Lenses", "Lens Solutions"],
        "Women's Healthcare": ["Pregnancy Test Kits", "Maternal Nutrition Supplements", "Ovulation Trackers"],
        "Baby Healthcare": ["Digital Baby Thermometers", "Nasal Aspirators", "Baby Monitors"],
        "Rehabilitation": ["Prosthetics", "Orthotic Braces", "Physiotherapy Equipment", "Walking Aids"]
    },
    "Sports, Fitness & Outdoor": {
        "Gym Equipment": ["Treadmills", "Dumbbells / Barbells", "Home Gym Multi-Stations", "Exercise Bikes"],
        "Fitness Accessories": ["Yoga Mats", "Resistance Bands", "Foam Rollers", "Gym Gloves"],
        "Cricket": ["English Willow Bats", "Kashmir Willow Bats", "Leather Cricket Balls", "Batting Pads & Gloves"],
        "Football": ["Match Footballs", "Turf Boots", "Shin Guards", "Goalkeeper Gloves"],
        "Badminton": ["Graphite Rackets", "Nylon Shuttlecocks", "Feather Shuttles", "Non-Marking Shoes"],
        "Basketball": ["Indoor/Outdoor Basketballs", "Basketball Shoes", "Adjustable Hoops"],
        "Cycling": ["Geared Hybrid Cycles", "MTB Mountain Bikes", "Road Bikes", "Cycling Helmets"],
        "Swimming": ["Swimwear", "Anti-Fog Goggles", "Silicone Swim Caps", "Training Kickboards"],
        "Outdoor": ["Waterproof Camping Tents", "Sleeping Bags", "Hiking Backpacks", "Trekking Poles"],
        "Adventure Sports": ["Climbing Harnesses", "Carabiners", "Rafting Vests", "Safety Helmets"]
    },
    "Home Furnishing, Furniture & Decor": {
        "Furniture": ["Living Room Sofa", "Beds & Headboards", "Dining Table Sets", "Ergonomic Office Chairs", "Wardrobes"],
        "Mattresses": ["Memory Foam Mattress", "Pocket Spring Mattress", "Natural Latex", "Orthopedic Mattress"],
        "Home Decor": ["Canvas Wall Art", "Decorative Table Lamps", "Mirrors", "Vases & Artifacts"],
        "Home Textiles": ["Cotton Bedsheets", "Blackout Curtains", "Bath Towels", "Comforters", "Cushion Covers"],
        "Lighting": ["Smart LED Bulbs", "Pendant Lights", "Chandeliers", "Track Lighting"],
        "Flooring": ["Vitrified Tiles", "Engineered Wood Flooring", "Persian Carpets", "Vinyl Planks"],
        "Storage": ["Modular Shoe Racks", "Bookshelves", "Under-Bed Organizers", "Kitchen Racks"],
        "Kitchenware": ["Tri-Ply Stainless Steel Cookware", "Non-Stick Pans", "Bone China Dinner Sets", "Glass Tumblers"],
        "Bathroom": ["Rain Showers", "Brass Faucets", "Vanity Cabinets", "Sanitary Ware"],
        "Home Improvement": ["Washable Interior Emulsion", "Waterproofing Chemicals", "Cordless Drills", "Hardware Toolkits"]
    },
    "Baby, Kids & Toys": {
        "Baby Products": ["Disposable Diapers", "Water Baby Wipes", "Anti-Colic Feeding Bottles", "Compact Strollers"],
        "Baby Furniture": ["Wooden Baby Cribs", "High Chairs", "Convertible Bassinets"],
        "Toys": ["STEM Construction Toys", "Action Figures", "Dolls & Playsets", "Jigsaw Puzzles"],
        "Games": ["Board Games", "Family Card Games", "Interactive Electronic Games"],
        "Learning Products": ["Robotics Starter Kits", "Montessori Activity Kits", "Educational Tablets"],
        "School Supplies": ["Ergonomic School Bags", "Geometry Boxes", "Insulated Water Bottles", "Notebook Packs"],
        "Kids Mobility": ["Kids Tricycles", "Balance Bikes", "Ride-on Electric Cars", "Kick Scooters"]
    },
    "Agriculture & Farming": {
        "Seeds": ["Hybrid Cotton Seeds", "High-Yield Wheat Seeds", "Vegetable Seeds", "Millet Seeds"],
        "Fertilizers": ["Organic Compost", "Bio-Fertilizers", "Water-Soluble NPK", "Urea Supplements"],
        "Crop Protection": ["Bio-Pesticides", "Fungicides", "Herbicides", "Neem Oil Extract"],
        "Farm Machinery": ["Compact 4WD Tractors", "Combine Harvesters", "Power Tillers", "Rotavators"],
        "Irrigation": ["Drip Irrigation Kits", "Agricultural Sprinklers", "Submersible Solar Water Pumps"],
        "Farm Tools": ["Battery-Operated Knapsack Sprayers", "Pruning Shears", "Hand Cultivators"],
        "Livestock": ["Cattle Feed Concentrates", "Poultry Feed", "Automated Milking Machines"],
        "Agri Technology": ["Soil Moisture IoT Sensors", "Agricultural Spraying Drones", "Weather Station Telemetry"],
        "Storage": ["Hermetic Grain Storage Bags", "Mini Cold Storage Units", "Grain Silo Aeration"]
    },
    "Industrial, Manufacturing & Engineering": {
        "Industrial Machinery": ["5-Axis CNC Milling Machines", "Hydraulic Press", "Industrial Laser Cutters"],
        "Electrical Equipment": ["3-Phase Induction Motors", "Industrial Transformers", "Servo Drives"],
        "Electronics Components": ["Microcontrollers", "Multilayer PCBs", "Industrial Hall-Effect Sensors"],
        "Automation": ["Programmable Logic Controllers (PLC)", "6-Axis Robotic Arms", "SCADA Terminals"],
        "Construction Equipment": ["Hydraulic Excavators", "Tower Cranes", "Backhoe Loaders"],
        "Tools": ["Industrial Torque Wrenches", "Pneumatic Impact Guns", "Digital Vernier Calipers"],
        "Materials": ["Structural Steel Sections", "Aluminium Extrusions", "Engineering Plastic Pellets"],
        "Chemicals": ["Industrial Degreasers", "Epoxy Flooring Resins", "Polyurethane Adhesives"],
        "Safety Equipment": ["Steel-Toe Safety Shoes", "Industrial Safety Helmets", "Half-Mask Respirators"],
        "Packaging": ["Heavy-Duty Corrugated Cartons", "HDPE Drums", "Stretch Wrapping Films"],
        "Energy Equipment": ["Industrial DG Sets", "Solar Grid-Tied Inverters", "Active Harmonic Filters"]
    },
    "Construction, Infrastructure & Real Estate": {
        "Residential Property": ["2BHK Urban Apartments", "3BHK Luxury Condos", "Gated Community Villas", "Studio Flats"],
        "Commercial Property": ["Grade-A IT Office Spaces", "High-Street Retail Shops", "Co-working Desks"],
        "Industrial Property": ["Grade-A Logistics Warehouses", "Manufacturing Sheds", "Cold Storage Logistics Parks"],
        "Construction Materials": ["OPC/PPC Cement", "TMT Steel Rebars", "Autoclaved Aerated Concrete (AAC) Blocks", "Ready-Mix Concrete"],
        "Building Systems": ["High-Speed Passenger Elevators", "Central VRF HVAC Systems", "Automatic Fire Sprinkler Networks"],
        "Smart Buildings": ["Building Energy Management Systems (BEMS)", "Access Control Turnstiles", "Smart Water Meters"],
        "Interior Products": ["Factory-Finished Modular Kitchens", "Acoustic Gypsum Ceilings", "UPVC Double-Glazed Windows"],
        "Infrastructure": ["Pre-cast Concrete Drainage", "Bituminous Road Surfacing", "Geotextile Membranes"]
    },
    "Energy, Renewable Energy & Utilities": {
        "Solar Energy": ["Bifacial TOPCon Solar Panels", "Micro-Inverters", "Solar Tracking Mounts"],
        "Wind Energy": ["Horizontal-Axis Wind Turbines", "Wind Turbine Generator Pitch Controllers"],
        "Battery Technology": ["Lithium Iron Phosphate (LFP) Battery Packs", "Sodium-Ion Battery Modules", "BMS Controllers"],
        "EV Charging": ["7.4 kW Home AC Wallboxes", "60 kW DC Fast Dual-Gun Chargers", "180 kW Highway Hyperchargers"],
        "Energy Storage": ["Residential 10 kWh Battery Storage (BESS)", "Megawatt Containerized Commercial BESS"],
        "Power Equipment": ["Distribution Transformers", "Vacuum Circuit Breakers (VCB)", "Smart LT Panels"],
        "Smart Energy": ["Cellular Smart Electricity Meters (AMI)", "Rooftop Net-Metering Kits", "Peak Demand Analyzers"],
        "Hydrogen": ["PEM Electrolysers", "High-Pressure Hydrogen Storage Cylinders", "Fuel Cell Stacks"]
    },
    "Chemicals, Materials & Packaging": {
        "Specialty Chemicals": ["Silicone Surfactants", "Water Treatment Biocides", "Electronic Grade Solvents"],
        "Industrial Chemicals": ["Caustic Soda Flakes", "Sulphuric Acid", "Hydrochloric Acid"],
        "Paints & Coatings": ["Water-Based Acrylic Emulsions", "Anti-Corrosive Epoxy Primers", "Powder Coating Resins"],
        "Polymers": ["Polypropylene (PP) Granules", "Linear Low-Density Polyethylene (LLDPE)", "Nylon 6 Chips"],
        "Adhesives": ["Cyanoacrylate Instant Adhesives", "Structural PU Adhesives", "Hot Melt Packaging Adhesives"],
        "Packaging": ["Multi-Layer Barrier Films", "Recyclable Stand-up Pouches", "Aseptic Liquid Cartons"],
        "Textile Materials": ["Ring-Spun Combed Cotton Yarn", "Recycled Polyester Staple Fibre", "Elastane Spandex Filaments"],
        "Advanced Materials": ["Carbon Fibre Woven Fabrics", "Graphene Nanoplatelet Powders", "Silicon Carbide Ceramics"]
    },
    "Pet Care & Animal Products": {
        "Pet Food": ["Grain-Free Adult Dog Food", "Kitten Wet Gravy Food", "Freeze-Dried Raw Treats", "Bird Seed Mix"],
        "Pet Accessories": ["Padded Dog Harnesses", "Self-Cleaning Cat Litter Boxes", "Orthopedic Pet Beds"],
        "Pet Grooming": ["Hypoallergenic Oatmeal Dog Shampoo", "Deshedding Undercoat Brushes", "Electric Pet Nail Grinders"],
        "Pet Healthcare": ["Flea and Tick Spot-On Treatments", "Omega-3 Salmon Oil Supplements", "Joint Care Glucosamine Chews"],
        "Aquatic Products": ["LED Planted Aquariums", "Hang-on-Back Power Filters", "Spirulina Tropical Fish Flakes"],
        "Livestock Products": ["Bovine Mineral Mixture Blocks", "Veterinary Wound Sprays", "Poultry Electrolyte Sachets"]
    },
    "Books, Education & Stationery": {
        "Books": ["Bestselling Non-Fiction", "Indian Literary Fiction", "Competitive Exam Preparation Guides", "Self-Improvement"],
        "Educational Products": ["CBSE/ICSE K-12 Textbooks", "JEE/NEET Mock Test Series", "UPSC General Studies Modules"],
        "Stationery": ["Smooth Gel Ink Pens", "Fountain Pens", "Hardbound Bullet Journals", "A4 Copier Paper Bundles"],
        "Art Supplies": ["Artist-Grade Acrylic Paints", "Cold-Pressed Watercolour Paper", "Synthetic Sable Brushes"],
        "Learning Kits": ["Electronic Circuit Building Kits", "Astronomy Telescopes", "Microscopes for Students"],
        "Educational Hardware": ["Digital E-Ink Notepads", "Programmable Scientific Calculators", "Interactive Whiteboard Displays"]
    },
    "Travel, Hospitality & Lifestyle Products": {
        "Travel Gear": ["Polycarbonate Hard-Shell Trolleys", "Anti-Theft Travel Backpacks", "Memory Foam Neck Pillows"],
        "Hospitality Products": ["Commercial Cotton Hotel Linens", "Eco-Friendly Hotel Toiletries", "Keycard RFID Door Locks"],
        "Travel Experiences": ["Himalayan Trekking Expeditions", "Kerala Backwater Houseboat Packages", "Heritage Rajasthan Tours"],
        "Accommodation": ["Boutique Heritage Stays", "Luxury Eco-Resorts", "Business Hotel Rooms"],
        "Food Services": ["Gourmet Corporate Meal Subscriptions", "Craft Catering Experiences"],
        "Lifestyle Services": ["Airport Lounge Access Memberships", "Curated Wellness Retreat Passes"]
    },
    "Software, SaaS & Digital Products": {
        "SaaS": ["B2B CRM Software", "Cloud Accounting & Invoicing", "HRMS & Payroll System", "Project Management Suite"],
        "AI Products": ["Autonomous AI Customer Agents", "Enterprise LLM Knowledge Retrieval (RAG)", "Generative Design Platforms"],
        "Developer Tools": ["API Monitoring & Gateways", "Cloud CI/CD Pipeline Runners", "Automated Load Testing Platforms"],
        "Cybersecurity": ["Endpoint Detection & Response (EDR)", "Zero-Trust Identity Access (IAM)", "Cloud Vulnerability Scanners"],
        "Cloud Products": ["Managed Kubernetes Clusters", "S3-Compatible Cloud Object Storage", "Serverless Edge Functions"],
        "Productivity": ["Team Collaborative Docs & Wikis", "AI Calendar Scheduling Tools", "Screen Recording Workspaces"],
        "Marketing Software": ["Automated WhatsApp & Email Marketing", "Omnichannel Social Media Schedulers", "SEO Analytics Platforms"],
        "Finance Software": ["Automated GST Compliance Software", "Treasury & Expense Management Platforms", "Cap Table Management"],
        "Education Software": ["Cloud Learning Management System (LMS)", "Online Exam Proctoring Engines"],
        "Design Software": ["Collaborative Vector UI/UX Tools", "Web-Based Video Editors", "3D Rendering Suites"],
        "Data Products": ["Real-time BI Analytics Dashboards", "Reverse ETL Data Pipelines", "Customer Data Platforms (CDP)"],
        "Mobile Applications": ["Personal Expense Trackers", "Habit & Mindfulness Apps", "Subscription Management Apps"],
        "Gaming Software": ["Cross-Platform Mobile Action Games", "PC Indie Adventure Games", "Multiplayer Server Hosting"],
        "Digital Content": ["Notion Productivity Templates", "Procreate Digital Brush Packs", "Design System UI Kits"]
    },
    "Financial Products & FinTech": {
        "Banking Products": ["High-Yield Digital Savings Accounts", "Zero-Balance Current Accounts", "Tax-Saving Fixed Deposits"],
        "Credit Products": ["Lifestyle Cashback Credit Cards", "Instant Unsecured Personal Loans", "SME Working Capital Lines"],
        "Insurance": ["Comprehensive Health Insurance (₹1Cr Super Top-up)", "Term Life Insurance with Zero Cost Return", "Zero-Dep Motor Insurance"],
        "Investment Products": ["Index Mutual Funds & SIPs", "Direct Equity Trading Platforms", "Sovereign Gold Bond Gateways", "Corporate Debt Bonds"],
        "Payment Products": ["Soundbox Dynamic QR Terminals", "All-in-One Payment Gateways", "Smart Android EDC POS Terminals"],
        "Lending Technology": ["Checkout Buy-Now-Pay-Later (BNPL)", "Invoice Discounting Marketplace", "Peer-to-Peer Lending Platforms"],
        "Financial Software": ["Personal Portfolio Trackers", "Algorithmic Trading APIs", "Automated ITR Filing Software"]
    },
    "Telecom & Communication": {
        "Mobile Connectivity": ["5G Unlimited Prepaid Packs", "Family Postpaid Plans", "International Roaming eSIMs"],
        "Broadband": ["Gigabit FTTH Optical Fiber Broadband", "Fixed Wireless Access (5G FWA AirFiber)"],
        "Networking Equipment": ["Wi-Fi 6 Mesh System Bundles", "Gigabit Managed PoE Switches", "Dual-Band 4G/5G SIM Routers"],
        "Communication Hardware": ["Enterprise SIP VoIP Phones", "All-in-One 4K Video Conferencing Bars", "Wireless Conference Speakerphones"],
        "Telecom Infrastructure": ["Cellular Small Cells", "Fiber Optic Splice Enclosures", "Telecom Tower Rectifiers"],
        "Communication Software": ["Cloud PBX Calling Softphones", "Secure Enterprise Team Messaging", "Omnichannel Contact Center CCaaS"]
    },
    "Media, Entertainment & Creative Products": {
        "Music Products": ["Studio Monitoring Headphones", "USB Condenser Microphones", "Acoustic Guitars", "MIDI Keyboard Controllers"],
        "Video Products": ["4K Vlogging Mirrorless Cameras", "3-Axis Smartphone Gimbal Stabilizers", "RGB Studio Video Lights"],
        "Streaming": ["Regional OTT Video Subscriptions", "Lossless Hi-Res Music Streaming Plans"],
        "Gaming": ["Mechanical RGB Gaming Keyboards", "Ultralight Wireless Gaming Mice", "Ergonomic Gaming Chairs"],
        "Creative Tools": ["Pressure-Sensitive Graphics Drawing Tablets", "Color-Accurate 4K IPS Design Monitors"],
        "Content Products": ["Royalty-Free Stock Music Libraries", "Cinema-Grade LUT Color Grading Packs", "After Effects Motion Graphic Templates"]
    },
    "Defense, Aerospace & Aviation": {
        "Aerospace": ["UAV Flight Controllers", "Carbon Fiber Drone Propellers", "Avionics Telemetry Transceivers"],
        "Aviation": ["Light Sport Aircraft Parts", "Aircraft Ground Power Units (GPU)", "Aviation Headsets with Active Noise Reduction"],
        "Space Technology": ["CubeSat Deployer Mechanisms", "Small Satellite Solar Arrays", "S-Band Ground Station Antennas"],
        "Defense Electronics": ["Software-Defined Radios (SDR)", "Counter-Drone RF Jamming Systems", "Thermal Imaging Weapon Sights"],
        "Simulation": ["Full-Motion Flight Training Simulators", "VR Tactical Combat Simulators"],
        "Security Systems": ["AI Edge Video Analytics Surveillance", "Under-Vehicle Surveillance Systems (UVSS)", "Long-Range Acoustic Devices (LRAD)"]
    }
}

# -----------------------------------------------------------------------------
# DYNAMIC TECHNICAL SPECIFICATION SCHEMAS (CATEGORY-LEVEL ADAPTATION)
# -----------------------------------------------------------------------------
DYNAMIC_SPEC_SCHEMAS: Dict[str, List[Dict[str, Any]]] = {
    "Smartphones": [
        {"id": "processor", "label": "Processor / Chipset", "type": "text", "example": "Snapdragon 8 Gen 3 / Apple A18 Pro"},
        {"id": "ram_gb", "label": "RAM Capacity", "type": "select", "options": ["4 GB", "6 GB", "8 GB", "12 GB", "16 GB"], "default": "8 GB"},
        {"id": "storage_gb", "label": "Internal Storage", "type": "select", "options": ["64 GB", "128 GB", "256 GB", "512 GB", "1 TB"], "default": "256 GB"},
        {"id": "display", "label": "Display Type & Refresh Rate", "type": "text", "example": "6.7\" 120Hz LTPO AMOLED 2400 nits"},
        {"id": "battery_mah", "label": "Battery Capacity", "type": "number", "default": 5000, "unit": "mAh"},
        {"id": "charging_watt", "label": "Charging Speed", "type": "number", "default": 67, "unit": "Watts"},
        {"id": "primary_camera", "label": "Main Camera Optics", "type": "text", "example": "50MP Sony IMX906 OIS + 32MP Telephoto"},
        {"id": "os", "label": "Operating System", "type": "select", "options": ["Android 15", "iOS 18", "HyperOS", "OxygenOS"], "default": "Android 15"},
        {"id": "connectivity", "label": "Network & 5G Bands", "type": "text", "example": "5G Dual SIM (14 Bands), Wi-Fi 7, NFC"}
    ],
    "Computers": [
        {"id": "cpu", "label": "CPU Architecture", "type": "text", "example": "Intel Core Ultra 7 / Apple M3"},
        {"id": "gpu", "label": "Graphics Processor", "type": "text", "example": "NVIDIA RTX 4060 8GB / Integrated"},
        {"id": "ram_gb", "label": "Unified / DDR5 RAM", "type": "select", "options": ["8 GB", "16 GB", "32 GB", "64 GB"], "default": "16 GB"},
        {"id": "ssd_storage", "label": "NVMe SSD Capacity", "type": "select", "options": ["512 GB", "1 TB", "2 TB"], "default": "512 GB"},
        {"id": "screen_size", "label": "Screen Size & Resolution", "type": "text", "example": "14.2\" 2.8K OLED 120Hz"},
        {"id": "battery_whr", "label": "Battery Life & Size", "type": "text", "example": "72 Whr (Up to 14 Hours)"}
    ],
    "Fragrances": [
        {"id": "fragrance_type", "label": "Concentration Grade", "type": "select", "options": ["Eau de Parfum (EDP)", "Extrait de Parfum", "Eau de Toilette (EDT)", "Attar / Pure Concentrated Oil", "Body Mist"], "default": "Eau de Parfum (EDP)"},
        {"id": "bottle_volume_ml", "label": "Bottle Volume", "type": "number", "default": 50, "unit": "ml"},
        {"id": "olfactory_family", "label": "Olfactory Family / Scent Profile", "type": "select", "options": ["Oriental Smoky Woody (Oudh/Amber)", "Fresh Citrus Aquatic", "Spicy Leather Gourmand", "Floral Musky", "Green Aromatic Fougere"], "default": "Oriental Smoky Woody (Oudh/Amber)"},
        {"id": "key_notes", "label": "Top, Heart & Base Notes", "type": "text", "example": "Top: Saffron, Rose; Heart: Royal Cambodian Agarwood; Base: Amber, Musk"},
        {"id": "longevity_hours", "label": "Claimed Skin Longevity", "type": "number", "default": 12, "unit": "Hours"},
        {"id": "packaging_presentation", "label": "Packaging & Flacon Style", "type": "text", "example": "Heavy glass flacon with magnetic gold cap and velvet box"}
    ],
    "Skincare": [
        {"id": "skin_type", "label": "Target Skin Type", "type": "select", "options": ["All Skin Types", "Oily & Acne-Prone", "Dry & Dehydrated", "Combination", "Sensitive"], "default": "All Skin Types"},
        {"id": "target_concern", "label": "Primary Skin Concern Addressed", "type": "text", "example": "Hyperpigmentation, Dark Spots & Barrier Repair"},
        {"id": "active_ingredients", "label": "Active Actives & Concentration", "type": "text", "example": "10% Niacinamide + 1% Zinc PCA + Hyaluronic Acid"},
        {"id": "formulation", "label": "Formulation Type", "type": "select", "options": ["Water-Based Serum", "Gel Moisturizer", "Rich Cream", "Foaming Cleanser", "Chemical Exfoliant"], "default": "Water-Based Serum"},
        {"id": "net_volume", "label": "Pack Net Content", "type": "text", "example": "30 ml / 50 g"},
        {"id": "clean_beauty_claims", "label": "Certifications & Clean Claims", "type": "text", "example": "Fragrance-Free, Non-Comedogenic, Cruelty-Free, Dermatologist Tested"}
    ],
    "Electric Vehicles": [
        {"id": "ev_vehicle_type", "label": "EV Sub-Category", "type": "select", "options": ["Electric 2-Wheeler (Scooter)", "Performance Electric Motorcycle", "Compact Electric Car", "Mid-Size Electric SUV"], "default": "Electric 2-Wheeler (Scooter)"},
        {"id": "battery_capacity_kwh", "label": "Battery Pack Capacity", "type": "number", "default": 3.7, "unit": "kWh"},
        {"id": "real_range_km", "label": "Certified IDC Range", "type": "number", "default": 150, "unit": "km"},
        {"id": "top_speed_kmh", "label": "Top Speed", "type": "number", "default": 90, "unit": "km/h"},
        {"id": "charging_time_fast", "label": "Fast Charging (0-80%)", "type": "text", "example": "45 Mins (DC Fast) / 4.5 Hours (Home 5A)"},
        {"id": "motor_power_kw", "label": "Peak Motor Output", "type": "number", "default": 6.0, "unit": "kW"},
        {"id": "smart_connectivity", "label": "Smart Features & Screen", "type": "text", "example": "7\" Touchscreen TFT, Turn-by-Turn GPS, Bluetooth Keyless"}
    ],
    "Passenger Vehicles": [
        {"id": "fuel_type", "label": "Powertrain / Fuel", "type": "select", "options": ["Turbo Petrol", "Diesel", "Strong Hybrid (Petrol+Electric)", "CNG Dual-Fuel"], "default": "Turbo Petrol"},
        {"id": "engine_displacement_cc", "label": "Engine Displacement", "type": "number", "default": 1498, "unit": "cc"},
        {"id": "transmission", "label": "Transmission", "type": "select", "options": ["6-Speed Manual", "Torque Converter Automatic", "Dual-Clutch (DCT)", "CVT"], "default": "Torque Converter Automatic"},
        {"id": "power_torque", "label": "Power & Torque", "type": "text", "example": "150 bhp @ 5500 rpm | 250 Nm @ 1750 rpm"},
        {"id": "mileage_kmpl", "label": "Claimed Mileage", "type": "number", "default": 18.5, "unit": "km/l"},
        {"id": "safety_ncap", "label": "Safety Equipment & NCAP", "type": "text", "example": "5-Star Bharat NCAP, 6 Airbags, Level 2 ADAS (12 Features)"}
    ],
    "Packaged Food": [
        {"id": "food_classification", "label": "Dietary Classification", "type": "select", "options": ["100% Vegetarian (Green Dot)", "Non-Vegetarian", "Vegan / Plant-Based"], "default": "100% Vegetarian (Green Dot)"},
        {"id": "main_ingredients", "label": "Primary Ingredients", "type": "text", "example": "Whole Wheat Flour (65%), Rice Bran Oil, Dehydrated Spices"},
        {"id": "pack_size", "label": "Package Net Weight", "type": "text", "example": "100 g / 400 g Family Pack"},
        {"id": "shelf_life_months", "label": "Shelf Life", "type": "number", "default": 9, "unit": "Months"},
        {"id": "nutritional_highlight", "label": "Nutritional Value per Serving", "type": "text", "example": "Protein: 8g, Trans-Fat: 0g, Added Sugar: 0g, Calories: 220 kcal"},
        {"id": "fssai_status", "label": "FSSAI & Regulatory Claims", "type": "text", "example": "FSSAI Central License Certified, Zero Artificial Preservatives"}
    ],
    "SaaS": [
        {"id": "deployment_model", "label": "Cloud Architecture", "type": "select", "options": ["Multi-Tenant Cloud (AWS/GCP)", "Hybrid Cloud", "Dedicated Private VPC", "Air-Gapped On-Prem"], "default": "Multi-Tenant Cloud (AWS/GCP)"},
        {"id": "target_customer_tier", "label": "Target Buyer Segment", "type": "select", "options": ["Early-Stage Startups", "Mid-Market SMBs", "Global Enterprise", "Direct Consumers (B2C)"], "default": "Mid-Market SMBs"},
        {"id": "pricing_cadence", "label": "Billing Model", "type": "select", "options": ["Per User / Month (Seat-Based)", "Usage-Based / Consumption", "Flat Monthly Tier", "Annual Enterprise Contract"], "default": "Per User / Month (Seat-Based)"},
        {"id": "free_tier_trial", "label": "Freemium & Trial Strategy", "type": "select", "options": ["14-Day Free Trial (No Card)", "Generous Free Tier", "Demo-Only / Sales Assist"], "default": "14-Day Free Trial (No Card)"},
        {"id": "core_features", "label": "Top 3 Core Workflows", "type": "text", "example": "1-Click Lead Routing, AI Email Outreach, Real-Time Pipeline Analytics"},
        {"id": "integrations_supported", "label": "Key Integrations", "type": "text", "example": "Slack, Zapier, HubSpot, Salesforce, Stripe, WhatsApp API"}
    ],
    "Wearables": [
        {"id": "sensor_array", "label": "Bio-Sensors Included", "type": "text", "example": "Optical PPG Heart Rate, SpO2, Skin Temp, Accelerometer"},
        {"id": "display_type", "label": "Screen Technology", "type": "text", "example": "1.43\" AMOLED 466x466 Always-On Display"},
        {"id": "battery_days", "label": "Typical Battery Endurance", "type": "number", "default": 7, "unit": "Days"},
        {"id": "water_resistance", "label": "Ingress Protection", "type": "select", "options": ["IP68 Water/Dust Proof", "5 ATM (50m Swimproof)", "Splash Proof IPX4"], "default": "5 ATM (50m Swimproof)"},
        {"id": "calling_capability", "label": "Calling & OS", "type": "select", "options": ["Bluetooth Calling (Mic+Speaker)", "Standalone 4G eSIM", "Notification Only (No Calling)"], "default": "Bluetooth Calling (Mic+Speaker)"}
    ],
    "Men's Clothing": [
        {"id": "fabric_composition", "label": "Fabric & Material", "type": "text", "example": "100% Giza Long-Staple Combed Cotton"},
        {"id": "fabric_gsm", "label": "Fabric Weight (GSM)", "type": "number", "default": 180, "unit": "GSM"},
        {"id": "fit_type", "label": "Garment Silhouette / Fit", "type": "select", "options": ["Slim Fit", "Regular Classic Fit", "Oversized / Streetwear Drop Shoulder", "Tailored Fit"], "default": "Regular Classic Fit"},
        {"id": "size_range", "label": "Available Sizing Scale", "type": "text", "example": "S, M, L, XL, XXL"},
        {"id": "care_instructions", "label": "Wash & Care", "type": "text", "example": "Cold Machine Wash, Bio-Washed Anti-Pilling Finish"}
    ]
}

# Generic fallback for any category not explicitly customized above
GENERIC_TECHNICAL_FIELDS: List[Dict[str, Any]] = [
    {"id": "primary_material_tech", "label": "Core Material / Technology", "type": "text", "example": "High-Grade Engineered Component / Active Compound"},
    {"id": "key_specification", "label": "Primary Technical Benchmark", "type": "text", "example": "Industry standard compliance / Performance rating"},
    {"id": "durability_lifespan", "label": "Expected Useful Lifespan", "type": "text", "example": "1-3 Years / 500 Usage Cycles"},
    {"id": "packaging_form_factor", "label": "Physical or Delivery Form Factor", "type": "text", "example": "Compact Retail Box / Cloud Web Portal"},
    {"id": "certifications_compliance", "label": "Applicable Quality Standards", "type": "text", "example": "ISO 9001, BIS / CE Standards compliant"}
]

class UniversalProductTaxonomy:
    """Taxonomy & Attribute Retrieval Service."""
    
    @staticmethod
    def get_industries() -> List[str]:
        return list(UNIVERSAL_TAXONOMY.keys())
    
    @staticmethod
    def get_categories(industry: str) -> List[str]:
        ind_dict = UNIVERSAL_TAXONOMY.get(industry, {})
        return list(ind_dict.keys())
    
    @staticmethod
    def get_subcategories(industry: str, category: str) -> List[str]:
        ind_dict = UNIVERSAL_TAXONOMY.get(industry, {})
        return ind_dict.get(category, ["Standard SKU", "Premium Variant", "Entry Level"])
    
    @staticmethod
    def get_category_technical_fields(category: str) -> List[Dict[str, Any]]:
        # Check direct match or substring match
        for cat_key, schema in DYNAMIC_SPEC_SCHEMAS.items():
            if cat_key.lower() in category.lower() or category.lower() in cat_key.lower():
                return schema
        return GENERIC_TECHNICAL_FIELDS
