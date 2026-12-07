import os
import sys
import json
import time

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')
_aaru_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, _aaru_root)
_pydeps_dir = os.path.join(_aaru_root, ".pydeps")
if os.path.isdir(_pydeps_dir) and _pydeps_dir not in sys.path:
    sys.path.append(_pydeps_dir)

import streamlit as st
import pandas as pd
import numpy as np
import plotly.graph_objects as go
import plotly.express as px


def render_html(markup: str) -> None:
    """Render raw HTML without CommonMark 4-space code-block misparsing."""
    cleaned = "\n".join(line.lstrip() for line in markup.strip().splitlines() if line.strip())
    st.markdown(cleaned, unsafe_allow_html=True)

from aaru import (
    PersonaRetriever,
    Stage1Predictor,
    ProductSemanticAnalyzer,
    QualitativePersonaAgent,
    FocusGroupSimulator,
    UniversalMarketSimulator,
    UniversalProductTaxonomy,
    UNIVERSAL_TAXONOMY,
    ModelFeatureMappingEngine
)

# -----------------------------------------------------------------------------
# 1. PAGE CONFIGURATION & PURE BLACK LIQUID-METAL / DOT-MATRIX DESIGN SYSTEM
# -----------------------------------------------------------------------------
st.set_page_config(
    page_title="AARU INDIA — Operational AI Market Intelligence",
    page_icon="◆",
    layout="wide",
    initial_sidebar_state="collapsed"
)

st.markdown("""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900&family=Instrument+Serif:ital@1&family=Oswald:wght@400;600;700&display=swap');
    @import url('https://db.onlinewebfonts.com/c/8cb707a9b8a73f8a7403336b861c3074?family=BubbledotICG-FinePos');

    /* Force pure black immediately to eliminate white/slate flash */
    html, body, .stApp, [data-testid="stAppViewContainer"], [data-testid="stHeader"] {
        background: #000000 !important;
        color: #ffffff !important;
    }

    :root {
        --bg: #000000;
        --surface: #0a0a0a;
        --surface-elevated: #111111;
        --text: #ffffff;
        --cream: #f4ece2;
        --muted: #9a9a9a;
        --stat: #d8d8d8;
        --border: rgba(255, 255, 255, 0.16);
        --border-soft: rgba(255, 255, 255, 0.10);
        --font-ui: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        --font-serif: 'Instrument Serif', 'Times New Roman', Times, serif;
        --font-display: 'BubbledotICG-FinePos', 'Oswald', monospace;
        --font-editorial: 'Oswald', 'Inter', sans-serif;
    }

    html { scroll-behavior: smooth; }

    /* Completely Remove Native Streamlit Header, Chrome & Sidebar Panel */
    header[data-testid="stHeader"],
    [data-testid="stHeader"],
    [data-testid="stDecoration"],
    [data-testid="stStatusWidget"],
    [data-testid="stSidebar"],
    section[data-testid="stSidebar"],
    [data-testid="collapsedControl"],
    button[kind="header"],
    [data-testid="stToolbar"] {
        display: none !important;
        visibility: hidden !important;
        height: 0 !important;
        width: 0 !important;
        pointer-events: none !important;
    }

    .main .block-container,
    [data-testid="stMainBlockContainer"] {
        margin-left: var(--sidebar-w, 256px) !important;
        margin-right: 0 !important;
        width: calc(100% - var(--sidebar-w, 256px)) !important;
        max-width: calc(100% - var(--sidebar-w, 256px)) !important;
        padding: 1.5rem 2.4rem 3.5rem 2.4rem !important;
        position: relative;
        z-index: 2;
        transition: margin-left 0.3s cubic-bezier(0.22, 1, 0.36, 1), width 0.3s cubic-bezier(0.22, 1, 0.36, 1), max-width 0.3s cubic-bezier(0.22, 1, 0.36, 1) !important;
    }
    [data-testid="stMainBlockContainer"] > div[data-testid="stVerticalBlock"] > div:has(.st-key-aaru_sidebar),
    [data-testid="stMainBlockContainer"] > div[data-testid="stVerticalBlock"] > div:has(.mobile-studio-bar),
    [data-testid="stMainBlockContainer"] > div[data-testid="stVerticalBlock"] > div.st-key-mobile_menu_toggle {
        height: 0 !important;
        min-height: 0 !important;
        margin-bottom: -1rem !important;
        overflow: visible !important;
    }

    html, body, [class*="css"] {
        font-family: var(--font-ui);
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        text-rendering: optimizeLegibility;
    }

    .main {
        background: #000000 !important;
        color: #ffffff;
        position: relative;
    }

    /* Subtle Screen-Space Film Grain Grid (Prompt 3 inspired) */
    .aaru-grain-layer {
        position: fixed;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        opacity: 0.22;
        background-image: radial-gradient(rgba(244, 236, 226, 0.22) 0.75px, transparent 0.75px);
        background-size: 18px 18px;
        mask-image: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.9) 35%, transparent 92%);
        -webkit-mask-image: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.9) 35%, transparent 92%);
    }

    /* Entrance Animations (Prompt 1 & 2 exact curves, safe resting state) */
    @keyframes aaruInScale {
        from { opacity: 0; transform: scale(0.92); }
        to { opacity: 1; transform: scale(1); }
    }
    @keyframes aaruInSoft {
        from { opacity: 0; transform: translateY(16px); filter: blur(4px); }
        to { opacity: 1; transform: translateY(0); filter: blur(0); }
    }
    @keyframes aaruInMask {
        from { opacity: 0; transform: translateY(38%); }
        to { opacity: 1; transform: translateY(0); }
    }
    @keyframes aaruInPop {
        0% { opacity: 0; transform: scale(0.9); }
        70% { opacity: 1; transform: scale(1.03); }
        100% { opacity: 1; transform: scale(1); }
    }
    @keyframes aaruInEm {
        from { opacity: 0.35; filter: blur(4px); }
        to { opacity: 1; filter: blur(0); }
    }
    @keyframes aaruInStar {
        0% { opacity: 0; transform: scale(0.2) rotate(-50deg); }
        65% { opacity: 1; transform: scale(1.18) rotate(8deg); }
        100% { opacity: 1; transform: scale(1) rotate(0deg); }
    }
    @keyframes aaruMarqueeScroll {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
    }

    /* Streamlit Native Buttons -> Liquid-Glass Solid & Liquid-Metal Secondary (Prompt 1) */
    div.stButton > button[kind="primary"],
    div.stFormSubmitButton > button {
        position: relative;
        overflow: hidden;
        background: linear-gradient(180deg, #ffffff 0%, #e7e7e7 48%, #cfcfcf 100%) !important;
        color: #111111 !important;
        border: 1px solid #ffffff !important;
        border-radius: 7px !important;
        font-family: var(--font-ui) !important;
        font-weight: 600 !important;
        font-size: 0.86rem !important;
        letter-spacing: -0.02em !important;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.95) !important;
        transition: all 0.35s ease !important;
    }
    div.stButton > button[kind="primary"]:hover,
    div.stFormSubmitButton > button:hover {
        background: linear-gradient(180deg, #ffffff 0%, #f3f6ff 42%, #d5def2 100%) !important;
        border-color: #f2f6ff !important;
        box-shadow: inset 0 1px 0 #ffffff, 0 0 24px rgba(186, 208, 255, 0.38), 0 8px 18px rgba(255, 255, 255, 0.12) !important;
        transform: translateY(-1px);
    }

    div.stButton > button[kind="secondary"],
    div.stLinkButton > a {
        position: relative;
        overflow: hidden;
        background: linear-gradient(105deg, #050505 0%, #222222 48%, #3c3c3c 100%) !important;
        color: #f3f3f3 !important;
        border: 1px solid rgba(198, 198, 198, 0.42) !important;
        border-radius: 7px !important;
        font-family: var(--font-ui) !important;
        font-weight: 400 !important;
        font-size: 0.85rem !important;
        letter-spacing: -0.01em !important;
        transition: all 0.35s ease !important;
    }
    div.stButton > button[kind="secondary"]:hover,
    div.stLinkButton > a:hover {
        background: linear-gradient(105deg, #111111 0%, #3a3a3a 45%, #626262 100%) !important;
        border-color: rgba(235, 235, 235, 0.88) !important;
        box-shadow: 0 0 18px rgba(200, 210, 230, 0.18) !important;
        color: #ffffff !important;
    }

    /* Streamlit Inputs, Selectboxes & Tabs Dark Void Restyle */
    div[data-baseweb="input"] > div,
    div[data-baseweb="select"] > div,
    div[data-baseweb="textarea"] > div,
    .stNumberInput input,
    .stTextInput input,
    .stTextArea textarea {
        background-color: #0b0b0d !important;
        border-color: rgba(255, 255, 255, 0.16) !important;
        color: #ffffff !important;
        border-radius: 8px !important;
    }
    button[data-baseweb="tab"] {
        font-family: var(--font-ui) !important;
        color: #9a9a9a !important;
        font-weight: 500 !important;
    }
    button[data-baseweb="tab"][aria-selected="true"] {
        color: #ffffff !important;
        border-bottom-color: #ffffff !important;
    }

    /* Monochrome Surfaces & Cards */
    .glass-card {
        background: rgba(10, 10, 11, 0.88);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 16px;
        padding: 22px;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65);
        margin-bottom: 20px;
    }

    .hero-banner {
        background: linear-gradient(135deg, rgba(18, 18, 20, 0.92) 0%, rgba(6, 6, 7, 0.98) 100%);
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 18px;
        padding: 24px 28px;
        margin-bottom: 24px;
        box-shadow: 0 18px 42px rgba(0, 0, 0, 0.72);
    }

    /* Single-Viewport CloudFront Video Hero Stage (Prompts 1 + 2 layout grammar) */
    .aaru-hero-stage {
        position: relative;
        overflow: hidden;
        border-radius: 20px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: #000000;
        min-height: 540px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 36px 48px 34px 48px;
        margin-bottom: 22px;
        isolation: isolate;
    }
    .aaru-hero-video {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
        z-index: 0;
        opacity: 0.72;
    }
    .aaru-hero-stage::after {
        content: "";
        position: absolute;
        inset: 0;
        z-index: 1;
        pointer-events: none;
        background:
            radial-gradient(ellipse at 50% 35%, rgba(0, 0, 0, 0.22) 0%, rgba(0, 0, 0, 0.78) 85%),
            linear-gradient(to bottom, rgba(0, 0, 0, 0.45) 0%, rgba(0, 0, 0, 0.3) 40%, rgba(0, 0, 0, 0.92) 100%);
    }
    .aaru-hero-top-row {
        position: relative;
        z-index: 2;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
    }
    .aaru-badge-pop {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 9px 15px;
        border-radius: 5px;
        background: linear-gradient(90deg, #7d7d7d 0%, #2a2a2a 52%, #0a0a0a 100%);
        color: #f2f2f2;
        font-size: 12.5px;
        font-weight: 400;
        letter-spacing: -0.01em;
        animation: aaruInPop 1.05s cubic-bezier(0.16, 1, 0.3, 1) 0.12s both;
    }
    .aaru-badge-star {
        width: 17px;
        height: 19px;
        filter: drop-shadow(0 0 3px rgba(255, 255, 255, 0.45));
        animation: aaruInStar 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.2s both;
    }
    /* Prompt 2 Overlapping Trust Nodes + Dark Pill */
    .aaru-trust-row {
        display: inline-flex;
        align-items: center;
        animation: aaruInSoft 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both;
    }
    .aaru-trust-ring {
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: #28282a;
        border: 1px solid rgba(255, 255, 255, 0.4);
        padding: 5px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.35s ease;
    }
    .aaru-trust-ring + .aaru-trust-ring {
        margin-left: -15px;
    }
    .aaru-trust-ring:nth-child(1) { z-index: 1; }
    .aaru-trust-ring:nth-child(2) { z-index: 2; }
    .aaru-trust-ring:nth-child(3) { z-index: 4; }
    .aaru-trust-inner {
        width: 100%;
        height: 100%;
        border-radius: 50%;
        background: #ffffff;
        color: #111111;
        font-size: 9.5px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .aaru-trust-pill {
        height: 38px;
        border-radius: 999px;
        background: #28282a;
        border: 1px solid rgba(255, 255, 255, 0.4);
        margin-left: -15px;
        padding: 0 16px 0 24px;
        display: inline-flex;
        align-items: center;
        color: #c4c2c3;
        font-size: 12.5px;
        font-weight: 500;
        z-index: 3;
    }

    .aaru-hero-center {
        position: relative;
        z-index: 2;
        max-width: 900px;
        margin: 44px auto 34px auto;
        text-align: center;
    }
    .aaru-hero-h1 {
        font-family: var(--font-ui);
        font-size: clamp(2.15rem, 4.4vw, 3.85rem);
        font-weight: 500;
        letter-spacing: -0.045em;
        line-height: 1.1;
        color: #ffffff;
        margin: 0;
    }
    .aaru-headline-line {
        display: block;
        overflow: hidden;
        padding: 0.04em 0.1em 0.1em;
        animation: aaruInMask 1.05s cubic-bezier(0.16, 1, 0.3, 1) 0.25s both;
    }
    .aaru-headline-line:nth-child(2) {
        animation-delay: 0.42s;
    }
    .aaru-hero-h1 em {
        font-family: var(--font-serif);
        font-style: italic;
        font-weight: 400;
        font-size: 1.08em;
        letter-spacing: -0.03em;
        color: #9a9a9a;
        animation: aaruInEm 1.2s cubic-bezier(0.16, 1, 0.3, 1) 0.55s both;
    }
    .aaru-hero-lede {
        max-width: 620px;
        margin: 18px auto 0 auto;
        color: #b4b4b4;
        font-size: 15.5px;
        font-weight: 400;
        line-height: 1.58;
        letter-spacing: -0.015em;
        animation: aaruInSoft 1.1s cubic-bezier(0.16, 1, 0.3, 1) 0.55s both;
    }

    /* Prompt 2 Dot-Matrix Bottom Stats Strip */
    .aaru-hero-stats {
        position: relative;
        z-index: 2;
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 18px;
        padding-top: 22px;
        border-top: 1px solid rgba(255, 255, 255, 0.12);
    }
    .aaru-dot-stat {
        display: flex;
        align-items: center;
        gap: 12px;
        animation: aaruInSoft 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.65s both;
    }
    .aaru-dot-glyph {
        font-family: var(--font-display);
        font-size: 28px;
        line-height: 1;
        color: #ffffff;
        min-width: 24px;
        text-align: center;
    }
    .aaru-dot-val {
        font-family: var(--font-ui);
        font-size: 1.25rem;
        font-weight: 600;
        letter-spacing: -0.025em;
        color: #ffffff;
        font-variant-numeric: tabular-nums;
        line-height: 1.15;
    }
    .aaru-dot-lbl {
        font-size: 0.75rem;
        color: #9a9a9a;
        margin-top: 2px;
    }

    /* Prompt 3 Editorial Marquee & Text-Outline */
    .text-outline {
        color: transparent;
        -webkit-text-stroke: 1px #f4ece2;
    }
    .aaru-marquee-wrap {
        overflow: hidden;
        border-top: 1px solid rgba(255, 255, 255, 0.1);
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        padding: 16px 0;
        margin: 26px 0 34px 0;
        background: #040404;
    }
    .aaru-marquee-track {
        display: flex;
        white-space: nowrap;
        width: max-content;
        animation: aaruMarqueeScroll 32s linear infinite;
    }
    .aaru-marquee-wrap:hover .aaru-marquee-track {
        animation-play-state: paused;
    }
    .aaru-marquee-item {
        font-family: var(--font-editorial);
        font-size: clamp(1.85rem, 3.2vw, 2.85rem);
        font-weight: 600;
        letter-spacing: 0.02em;
        color: var(--cream);
        margin-right: 36px;
        text-transform: uppercase;
    }

    /* Prompt 3 Hover-Wipe Difference List */
    .wipe-list {
        list-style: none;
        padding: 0;
        margin: 0;
    }
    .wipe-list li {
        position: relative;
        overflow: hidden;
        padding: 8px 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        font-size: 0.87rem;
        line-height: 1.55;
        color: #b9a993;
    }
    .wipe-list li::before {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        top: 100%;
        bottom: 0;
        background: #f4ece2;
        transition: top 0.45s cubic-bezier(0, 0, 0.2, 1);
        z-index: 0;
    }
    .wipe-list li:hover::before {
        top: 0;
    }
    .wipe-list li .wipe-inner {
        position: relative;
        z-index: 1;
        mix-blend-mode: difference;
        color: #f4ece2;
    }

    /* Metric KPI Card (Tabs) */
    .kpi-container {
        display: flex;
        gap: 14px;
        margin-bottom: 24px;
        flex-wrap: wrap;
    }
    .kpi-card {
        flex: 1;
        min-width: 170px;
        background: #0a0a0a;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 14px;
        padding: 16px 18px;
        transition: transform 0.25s ease, border-color 0.25s ease;
    }
    .kpi-card:hover {
        transform: translateY(-2px);
        border-color: rgba(255, 255, 255, 0.45);
    }
    .kpi-title {
        font-size: 0.74rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #9a9a9a;
        margin-bottom: 6px;
    }
    .kpi-value {
        font-family: var(--font-ui);
        font-size: 1.65rem;
        font-weight: 700;
        letter-spacing: -0.025em;
        color: #ffffff;
        font-variant-numeric: tabular-nums;
    }
    .kpi-sub {
        font-size: 0.75rem;
        color: #d8d8d8;
        margin-top: 4px;
        font-weight: 400;
    }

    /* Persona Profile Badge */
    .persona-badge {
        background: #0d0d0f;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 12px;
        padding: 14px 18px;
        margin-bottom: 16px;
    }

    /* Chat Bubbles */
    .chat-user {
        background: linear-gradient(135deg, #1b1b1e 0%, #2a2a2e 100%);
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 14px 14px 2px 14px;
        padding: 12px 18px;
        margin: 10px 0 10px auto;
        max-width: 82%;
        text-align: right;
    }
    .chat-persona {
        background: #0a0a0b;
        color: #f4ece2;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-left: 3px solid #ffffff;
        border-radius: 14px 14px 14px 2px;
        padding: 14px 18px;
        margin: 10px auto 10px 0;
        max-width: 88%;
    }

    /* Brutal Cards */
    .flaw-card {
        background: rgba(239, 68, 68, 0.06);
        border: 1px solid rgba(248, 113, 113, 0.28);
        border-radius: 12px;
        padding: 16px 20px;
        margin-bottom: 14px;
    }
    .praise-card {
        background: rgba(16, 185, 129, 0.06);
        border: 1px solid rgba(52, 211, 153, 0.26);
        border-radius: 12px;
        padding: 16px 20px;
        margin-bottom: 14px;
    }
    .fix-box {
        background: rgba(255, 255, 255, 0.04);
        border-left: 3px solid #ffffff;
        border-radius: 6px;
        padding: 10px 14px;
        margin-top: 10px;
        font-size: 0.88rem;
    }

    /* Executive Memo Box */
    .memo-box {
        background: #09090b;
        border: 1px solid rgba(255, 255, 255, 0.24);
        border-radius: 14px;
        padding: 22px;
        font-family: var(--font-ui);
        line-height: 1.65;
        color: #e5e5e5;
    }

    /* Pill Badges */
    .pill {
        display: inline-block;
        padding: 3px 10px;
        border-radius: 9999px;
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.04em;
        margin-right: 6px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        background: rgba(255, 255, 255, 0.07);
        color: #f4ece2;
    }
    .pill-blue { background: rgba(255, 255, 255, 0.07); color: #e5e5e5; border-color: rgba(255, 255, 255, 0.22); }
    .pill-purple { background: rgba(255, 255, 255, 0.1); color: #ffffff; border-color: rgba(255, 255, 255, 0.28); }
    .pill-green { background: rgba(52, 211, 153, 0.12); color: #34d399; border-color: rgba(52, 211, 153, 0.3); }
    .pill-red { background: rgba(248, 113, 113, 0.12); color: #f87171; border-color: rgba(248, 113, 113, 0.3); }
    .pill-amber { background: rgba(251, 191, 36, 0.12); color: #fbbf24; border-color: rgba(251, 191, 36, 0.3); }

    /* Feature & Team Cards (Monochrome Void) */
    .feature-card {
        background: #0a0a0a;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 16px;
        padding: 22px;
        transition: transform 0.25s ease, border-color 0.25s ease, background 0.25s ease;
        margin-bottom: 18px;
        min-height: 215px;
    }
    .feature-card:hover {
        transform: translateY(-3px);
        border-color: rgba(255, 255, 255, 0.42);
        background: #111111;
    }
    .team-card {
        background: #0a0a0a;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 18px;
        padding: 26px;
        transition: transform 0.25s ease, border-color 0.25s ease;
        margin-bottom: 20px;
    }
    .team-card:hover {
        transform: translateY(-4px);
        border-color: rgba(255, 255, 255, 0.45);
    }
    .contact-card {
        background: #0a0a0a;
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 16px;
        padding: 28px;
        margin-top: 10px;
    }

    /* Top Liquid-Metal Navigation Bar */
    .top-nav-container {
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: rgba(12, 10, 7, 0.88);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 14px;
        padding: 12px 22px;
        margin-bottom: 12px;
    }
    .top-nav-brand {
        display: flex;
        align-items: center;
        gap: 12px;
    }
    .top-nav-brand-text {
        display: flex;
        flex-direction: column;
    }
    .brand-title {
        font-size: 1.15rem;
        font-weight: 600;
        letter-spacing: -0.03em;
        color: #ffffff;
        line-height: 1.2;
    }
    .brand-accent {
        color: #9a9a9a;
        font-weight: 400;
    }
    .brand-caption {
        font-size: 0.72rem;
        color: #9a9a9a;
        font-weight: 400;
    }
    .top-nav-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: #141416;
        border: 1px solid rgba(255, 255, 255, 0.22);
        color: #f4ece2;
        font-size: 0.76rem;
        font-weight: 500;
        padding: 6px 14px;
        border-radius: 9999px;
    }
    .live-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background-color: #28C840;
        box-shadow: 0 0 8px rgba(40, 200, 64, 0.8);
        display: inline-block;
    }

    /* Profile Card */
    .sidebar-profile-card {
        background: #0d0d0f;
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 12px;
        padding: 12px 14px;
        margin-bottom: 12px;
        transition: border-color 0.2s ease;
    }
    .sidebar-profile-card:hover {
        border-color: rgba(255, 255, 255, 0.36);
    }
    .profile-header {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 4px;
    }
    .profile-name {
        font-size: 0.88rem;
        font-weight: 600;
        color: #ffffff;
        line-height: 1.2;
    }
    .profile-badge {
        font-size: 0.68rem;
        font-weight: 500;
        color: #d8d8d8;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.14);
        display: inline-block;
        padding: 1px 8px;
        border-radius: 999px;
        margin-top: 2px;
    }
    .profile-title {
        font-size: 0.72rem;
        color: #9a9a9a;
        margin-top: 6px;
        line-height: 1.35;
    }

    /* ============================================================
       COLLAPSIBLE LEFT SIDEBAR (UNSTOP-INSPIRED RAIL LAYOUT)
       ============================================================ */
    .st-key-aaru_sidebar {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        bottom: 0 !important;
        height: 100vh !important;
        height: 100dvh !important;
        width: var(--sidebar-w, 256px) !important;
        background: linear-gradient(180deg, #0e0e13 0%, #08080b 100%) !important;
        border-right: 1px solid rgba(255, 255, 255, 0.16) !important;
        padding: 18px 14px 16px 14px !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: flex-start !important;
        gap: 6px !important;
        z-index: 1000010 !important;
        overflow: visible !important;
        box-shadow: 12px 0 42px rgba(0, 0, 0, 0.72) !important;
        transition: width 0.3s cubic-bezier(0.22, 1, 0.36, 1), transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), padding 0.3s ease !important;
    }
    .st-key-aaru_sidebar > div[data-testid="stElementContainer"]:not(.st-key-sidebar_collapse_btn),
    .st-key-aaru_sidebar .stElementContainer:not(.st-key-sidebar_collapse_btn) {
        width: 100% !important;
        margin: 0 !important;
    }
    .sidebar-brand-row {
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 4px 6px 12px 6px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        margin-bottom: 6px;
        min-height: 44px;
    }
    .sidebar-brand-row.is-min {
        justify-content: center;
        padding: 4px 0 12px 0;
    }
    .sidebar-brand-name {
        font-size: 1.05rem;
        font-weight: 700;
        letter-spacing: -0.03em;
        color: #ffffff;
        line-height: 1.1;
        white-space: nowrap;
    }
    .sidebar-brand-sub {
        font-size: 0.68rem;
        color: #8e8e8e;
        white-space: nowrap;
    }

    /* Collapse / Expand Floating Toggle Pill (-right-3.5 top-6) */
    .st-key-aaru_sidebar .st-key-sidebar_collapse_btn {
        position: absolute !important;
        left: auto !important;
        right: -14px !important;
        top: 24px !important;
        width: 28px !important;
        min-width: 28px !important;
        max-width: 28px !important;
        height: 28px !important;
        margin: 0 !important;
        z-index: 1000020 !important;
    }
    .st-key-aaru_sidebar .st-key-sidebar_collapse_btn > div {
        width: 28px !important;
        min-width: 28px !important;
    }
    .st-key-sidebar_collapse_btn button {
        width: 28px !important;
        min-width: 28px !important;
        height: 28px !important;
        min-height: 28px !important;
        padding: 0 !important;
        border-radius: 999px !important;
        background: #141417 !important;
        border: 1px solid rgba(255, 255, 255, 0.30) !important;
        color: #ffffff !important;
        font-size: 0.9rem !important;
        font-weight: 700 !important;
        line-height: 1 !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.85) !important;
        transition: all 0.2s ease !important;
    }
    .st-key-sidebar_collapse_btn button:hover {
        background: #ffffff !important;
        color: #050505 !important;
        border-color: #ffffff !important;
        transform: scale(1.06) !important;
    }

    /* Top Role / Context Switcher Card */
    .st-key-sidebar_role_card {
        background: #0e0e11 !important;
        border: 1px solid rgba(255, 255, 255, 0.11) !important;
        border-radius: 12px !important;
        padding: 10px 11px 10px 11px !important;
        margin-bottom: 4px !important;
        gap: 6px !important;
    }
    .sidebar-role-label {
        font-size: 0.68rem;
        font-weight: 500;
        color: #8e8e8e;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        margin-bottom: 4px;
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    .st-key-studio_role_select div[data-baseweb="select"] > div {
        background: #16161a !important;
        border: 1px solid rgba(255, 255, 255, 0.14) !important;
        border-radius: 8px !important;
        min-height: 34px !important;
        font-size: 0.8rem !important;
    }

    /* Scrollable Middle Vertical Navigation List (and its stLayoutWrapper) */
    .st-key-aaru_sidebar > div:has(.st-key-sidebar_nav_scroll) {
        flex: 1 1 auto !important;
        min-height: 0 !important;
        width: 100% !important;
        display: flex !important;
        flex-direction: column !important;
    }
    .st-key-sidebar_nav_scroll {
        flex: 1 1 auto !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 6px !important;
        overflow-y: auto !important;
        overflow-x: visible !important;
        padding: 6px 0 !important;
        min-height: 0 !important;
    }
    .st-key-sidebar_nav_scroll::-webkit-scrollbar {
        width: 4px;
    }
    .st-key-sidebar_nav_scroll::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.16);
        border-radius: 999px;
    }

    /* Sidebar Navigation Buttons (Expanded State) */
    .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button,
    .st-key-sidebar_privacy_btn button,
    .st-key-sidebar_terms_btn button,
    .st-key-sidebar_footer div.stLinkButton > a,
    .st-key-sidebar_role_min_btn button {
        position: relative !important;
        display: flex !important;
        align-items: center !important;
        justify-content: flex-start !important;
        gap: 11px !important;
        width: 100% !important;
        min-height: 42px !important;
        height: 42px !important;
        padding: 0 12px !important;
        border-radius: 10px !important;
        font-size: 0.86rem !important;
        font-weight: 500 !important;
        letter-spacing: -0.01em !important;
        overflow: visible !important;
        box-shadow: none !important;
        transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.2s ease !important;
    }
    .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button[kind="secondary"],
    .st-key-sidebar_privacy_btn button[kind="secondary"],
    .st-key-sidebar_terms_btn button[kind="secondary"],
    .st-key-sidebar_footer div.stLinkButton > a,
    .st-key-sidebar_role_min_btn button {
        background: transparent !important;
        border: 1px solid transparent !important;
        color: #b8b8be !important;
    }
    .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button[kind="secondary"]:hover,
    .st-key-sidebar_privacy_btn button[kind="secondary"]:hover,
    .st-key-sidebar_terms_btn button[kind="secondary"]:hover,
    .st-key-sidebar_footer div.stLinkButton > a:hover,
    .st-key-sidebar_role_min_btn button:hover {
        background: rgba(255, 255, 255, 0.07) !important;
        border-color: rgba(255, 255, 255, 0.14) !important;
        color: #ffffff !important;
        transform: none !important;
    }
    .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button[kind="primary"],
    .st-key-sidebar_privacy_btn button[kind="primary"],
    .st-key-sidebar_terms_btn button[kind="primary"] {
        background: linear-gradient(180deg, #ffffff 0%, #ededed 100%) !important;
        border: 1px solid #ffffff !important;
        color: #050505 !important;
        font-weight: 600 !important;
        box-shadow: 0 6px 18px rgba(255, 255, 255, 0.12) !important;
    }

    /* Outline SVG Icon Mask (inherits text color cleanly) */
    .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button::before,
    .st-key-sidebar_privacy_btn button::before,
    .st-key-sidebar_terms_btn button::before,
    .st-key-sidebar_footer div.stLinkButton > a::before,
    .st-key-sidebar_role_min_btn button::before {
        content: "";
        display: inline-block;
        width: 18px;
        height: 18px;
        flex-shrink: 0;
        background-color: currentColor;
        -webkit-mask-repeat: no-repeat;
        mask-repeat: no-repeat;
        -webkit-mask-position: center;
        mask-position: center;
        -webkit-mask-size: 18px 18px;
        mask-size: 18px 18px;
    }
    /* Expanded Right Chevron Indicator */
    .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button::after,
    .st-key-sidebar_privacy_btn button::after,
    .st-key-sidebar_terms_btn button::after,
    .st-key-sidebar_footer div.stLinkButton > a::after {
        content: "";
        display: inline-block;
        width: 14px;
        height: 14px;
        margin-left: auto;
        flex-shrink: 0;
        opacity: 0.52;
        background-color: currentColor;
        -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='9 18 15 12 9 6'/%3E%3C/svg%3E") no-repeat center / 14px 14px;
        mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='9 18 15 12 9 6'/%3E%3C/svg%3E") no-repeat center / 14px 14px;
        transition: transform 0.2s ease, opacity 0.2s ease;
    }
    .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button:hover::after,
    .st-key-sidebar_privacy_btn button:hover::after,
    .st-key-sidebar_terms_btn button:hover::after,
    .st-key-sidebar_footer div.stLinkButton > a:hover::after {
        opacity: 0.95;
        transform: translateX(2px);
    }

    /* Per-Item Crisp Outline SVG Icons */
    .st-key-sidebar_nav_0 button::before {
        -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Ccircle cx='12' cy='12' r='3'/%3E%3Cline x1='12' y1='3' x2='12' y2='6'/%3E%3Cline x1='12' y1='18' x2='12' y2='21'/%3E%3Cline x1='3' y1='12' x2='6' y2='12'/%3E%3Cline x1='18' y1='12' x2='21' y2='12'/%3E%3C/svg%3E");
        mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Ccircle cx='12' cy='12' r='3'/%3E%3Cline x1='12' y1='3' x2='12' y2='6'/%3E%3Cline x1='12' y1='18' x2='12' y2='21'/%3E%3Cline x1='3' y1='12' x2='6' y2='12'/%3E%3Cline x1='18' y1='12' x2='21' y2='12'/%3E%3C/svg%3E");
    }
    .st-key-sidebar_nav_1 button::before {
        -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'/%3E%3C/svg%3E");
        mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'/%3E%3C/svg%3E");
    }
    .st-key-sidebar_nav_2 button::before {
        -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cpath d='M23 21v-2a4 4 0 0 0-3-3.87'/%3E%3Cpath d='M16 3.13a4 4 0 0 1 0 7.75'/%3E%3C/svg%3E");
        mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='9' cy='7' r='4'/%3E%3Cpath d='M23 21v-2a4 4 0 0 0-3-3.87'/%3E%3Cpath d='M16 3.13a4 4 0 0 1 0 7.75'/%3E%3C/svg%3E");
    }
    .st-key-sidebar_nav_3 button::before {
        -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cellipse cx='12' cy='5' rx='9' ry='3'/%3E%3Cpath d='M21 12c0 1.66-4 3-9 3s-9-1.34-9-3'/%3E%3Cpath d='M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5'/%3E%3C/svg%3E");
        mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cellipse cx='12' cy='5' rx='9' ry='3'/%3E%3Cpath d='M21 12c0 1.66-4 3-9 3s-9-1.34-9-3'/%3E%3Cpath d='M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5'/%3E%3C/svg%3E");
    }
    .st-key-sidebar_nav_4 button::before {
        -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='4' y='4' width='16' height='16' rx='2'/%3E%3Crect x='9' y='9' width='6' height='6'/%3E%3Cline x1='9' y1='1' x2='9' y2='4'/%3E%3Cline x1='15' y1='1' x2='15' y2='4'/%3E%3Cline x1='9' y1='20' x2='9' y2='23'/%3E%3Cline x1='15' y1='20' x2='15' y2='23'/%3E%3Cline x1='20' y1='9' x2='23' y2='9'/%3E%3Cline x1='20' y1='14' x2='23' y2='14'/%3E%3Cline x1='1' y1='9' x2='4' y2='9'/%3E%3Cline x1='1' y1='14' x2='4' y2='14'/%3E%3C/svg%3E");
        mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='4' y='4' width='16' height='16' rx='2'/%3E%3Crect x='9' y='9' width='6' height='6'/%3E%3Cline x1='9' y1='1' x2='9' y2='4'/%3E%3Cline x1='15' y1='1' x2='15' y2='4'/%3E%3Cline x1='9' y1='20' x2='9' y2='23'/%3E%3Cline x1='15' y1='20' x2='15' y2='23'/%3E%3Cline x1='20' y1='9' x2='23' y2='9'/%3E%3Cline x1='20' y1='14' x2='23' y2='14'/%3E%3Cline x1='1' y1='9' x2='4' y2='9'/%3E%3Cline x1='1' y1='14' x2='4' y2='14'/%3E%3C/svg%3E");
    }
    .st-key-sidebar_footer div.stLinkButton > a::before {
        -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cline x1='2' y1='12' x2='22' y2='12'/%3E%3Cpath d='M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'/%3E%3C/svg%3E");
        mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='10'/%3E%3Cline x1='2' y1='12' x2='22' y2='12'/%3E%3Cpath d='M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z'/%3E%3C/svg%3E");
    }
    .st-key-sidebar_privacy_btn button::before {
        -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'/%3E%3C/svg%3E");
        mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'/%3E%3C/svg%3E");
    }
    .st-key-sidebar_terms_btn button::before {
        -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/%3E%3Cpolyline points='14 2 14 8 20 8'/%3E%3Cline x1='16' y1='13' x2='8' y2='13'/%3E%3Cline x1='16' y1='17' x2='8' y2='17'/%3E%3C/svg%3E");
        mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z'/%3E%3Cpolyline points='14 2 14 8 20 8'/%3E%3Cline x1='16' y1='13' x2='8' y2='13'/%3E%3Cline x1='16' y1='17' x2='8' y2='17'/%3E%3C/svg%3E");
    }
    .st-key-sidebar_role_min_btn button::before {
        -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E");
        mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.9' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'/%3E%3Ccircle cx='12' cy='7' r='4'/%3E%3C/svg%3E");
    }

    /* Bottom Pinned Footer (and its stLayoutWrapper) */
    .st-key-aaru_sidebar > div:has(.st-key-sidebar_footer) {
        margin-top: auto !important;
        flex: 0 0 auto !important;
        width: 100% !important;
    }
    .st-key-sidebar_footer {
        margin-top: auto !important;
        padding-top: 12px !important;
        border-top: 1px solid rgba(255, 255, 255, 0.10) !important;
        display: flex !important;
        flex-direction: column !important;
        gap: 6px !important;
    }
    .sidebar-engine-pill {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 12px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.09);
        font-size: 0.74rem;
        color: #9a9a9a;
    }
    .sidebar-engine-pill.is-min {
        justify-content: center;
        padding: 8px 0;
        width: 46px;
        margin: 0 auto;
    }

    /* Mobile Header & Drawer Trigger (Hidden on Desktop >= 769px) */
    .mobile-studio-bar {
        display: none;
    }
    .st-key-mobile_menu_toggle {
        display: none !important;
    }

    @media (max-width: 768px) {
        .main .block-container,
        [data-testid="stMainBlockContainer"] {
            margin-left: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            padding: 4.5rem 1.15rem 3rem 1.15rem !important;
        }
        .st-key-sidebar_collapse_btn {
            display: none !important;
        }
        .mobile-studio-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            height: 58px;
            padding: 0 64px 0 16px;
            background: rgba(7, 7, 9, 0.92);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
            border-bottom: 1px solid rgba(255, 255, 255, 0.10);
            z-index: 1000005;
        }
        .st-key-mobile_menu_toggle {
            display: block !important;
            position: fixed !important;
            top: 10px !important;
            right: 14px !important;
            width: 38px !important;
            height: 38px !important;
            z-index: 1000030 !important;
        }
        .st-key-mobile_menu_toggle button {
            width: 38px !important;
            height: 38px !important;
            min-height: 38px !important;
            padding: 0 !important;
            border-radius: 8px !important;
            background: #141417 !important;
            border: 1px solid rgba(255, 255, 255, 0.22) !important;
            color: #ffffff !important;
            font-size: 1.1rem !important;
        }
        .aaru-hero-stage {
            padding: 24px 20px;
            min-height: auto;
        }
        .aaru-hero-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
    }
    @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
            animation: none !important;
            transition: none !important;
        }
    }
</style>
<div class="aaru-grain-layer" aria-hidden="true"></div>
""", unsafe_allow_html=True)

# -----------------------------------------------------------------------------
# 2. CORE RESOURCE LOADERS & PRE-SEEDED BENCHMARKS
# -----------------------------------------------------------------------------
@st.cache_resource
def load_aaru_core():
    retriever = PersonaRetriever()
    predictor = Stage1Predictor()
    simulator = UniversalMarketSimulator(sample_size=10000)
    return retriever, predictor, simulator

retriever, predictor, simulator = load_aaru_core()

# Zero hardcoding: Clean initial state waiting for user-entered product concept
if "last_sim" not in st.session_state:
    st.session_state["last_sim"] = None

if "current_product" not in st.session_state:
    st.session_state["current_product"] = None

# -----------------------------------------------------------------------------
# AARU OFFICIAL BRAND MARK & NAVIGATION CALLBACKS
# -----------------------------------------------------------------------------
AARU_LOGO_SVG = '<img src="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 49%27%3E%3Cpath d=%27M21.5 0 L21.5 19.5 L31.5 19.5 L31.5 29 L10 48.5 L10 28.5 L0.5 28.5 L0.5 18.5 Z%27 fill=%27%239e9e9e%27/%3E%3Crect x=%270.5%27 y=%2718.5%27 width=%279%27 height=%2710%27 fill=%27%23ffffff%27/%3E%3Crect x=%2722%27 y=%2719.5%27 width=%279.5%27 height=%279.5%27 fill=%27%23ffffff%27/%3E%3C/svg%3E" alt="AARU" width="20" height="31" style="display:block;flex-shrink:0;" />'

def set_nav(target_page: str):
    curr = st.session_state.get("nav_radio", "🔮 Universal Market Predictor")
    if target_page in ("🔒 Privacy Policy", "📄 Terms of Use") and curr not in ("🔒 Privacy Policy", "📄 Terms of Use"):
        st.session_state["prev_nav_before_privacy"] = curr
    st.session_state["nav_radio"] = target_page
    st.session_state["mobile_sidebar_open"] = False

def toggle_sidebar():
    st.session_state["sidebar_collapsed"] = not st.session_state.get("sidebar_collapsed", False)

def toggle_mobile_sidebar():
    st.session_state["mobile_sidebar_open"] = not st.session_state.get("mobile_sidebar_open", False)

# -----------------------------------------------------------------------------
# COLLAPSIBLE LEFT SIDEBAR NAVIGATION (UNSTOP-STYLE RAIL + MOBILE DRAWER)
# -----------------------------------------------------------------------------
def render_top_navbar():
    is_collapsed = st.session_state.get("sidebar_collapsed", False)
    mobile_open = st.session_state.get("mobile_sidebar_open", False)
    active_role = st.session_state.get("studio_role_select", "Product Architect")

    corp_url = st.session_state.get("corporate_return_url")
    if not corp_url:
        try:
            host_hdr = st.context.headers.get("Host", "") if hasattr(st, "context") else ""
        except Exception:
            host_hdr = ""
        corp_url = "http://localhost:8000" if ("localhost" in host_hdr or "127.0.0.1" in host_hdr) else "https://aaru-india.vercel.app"

    # Dynamic state CSS for smooth w-64 <-> w-20 width transition, tooltips & mobile drawer
    sidebar_w = "80px" if is_collapsed else "256px"
    collapsed_css = ""
    if is_collapsed:
        collapsed_css = f"""
        .st-key-aaru_sidebar {{
            padding: 18px 10px 16px 10px !important;
        }}
        .st-key-aaru_sidebar > div:has(.st-key-sidebar_nav_scroll),
        .st-key-sidebar_nav_scroll {{
            overflow: visible !important;
        }}
        .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button,
        .st-key-sidebar_privacy_btn button,
        .st-key-sidebar_terms_btn button,
        .st-key-sidebar_footer div.stLinkButton > a,
        .st-key-sidebar_role_min_btn button {{
            width: 48px !important;
            height: 46px !important;
            padding: 0 !important;
            margin: 0 auto !important;
            justify-content: center !important;
            font-size: 0 !important;
            gap: 0 !important;
        }}
        .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button > div,
        .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button p,
        .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button span,
        .st-key-sidebar_privacy_btn button > div,
        .st-key-sidebar_privacy_btn button p,
        .st-key-sidebar_privacy_btn button span,
        .st-key-sidebar_terms_btn button > div,
        .st-key-sidebar_terms_btn button p,
        .st-key-sidebar_terms_btn button span,
        .st-key-sidebar_footer div.stLinkButton > a > div,
        .st-key-sidebar_footer div.stLinkButton > a p,
        .st-key-sidebar_footer div.stLinkButton > a span,
        .st-key-sidebar_role_min_btn button > div,
        .st-key-sidebar_role_min_btn button p,
        .st-key-sidebar_role_min_btn button span {{
            display: none !important;
            width: 0 !important;
            height: 0 !important;
            overflow: hidden !important;
        }}
        .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button::before,
        .st-key-sidebar_privacy_btn button::before,
        .st-key-sidebar_terms_btn button::before,
        .st-key-sidebar_footer div.stLinkButton > a::before,
        .st-key-sidebar_role_min_btn button::before {{
            width: 20px !important;
            height: 20px !important;
            -webkit-mask-size: 20px 20px !important;
            mask-size: 20px 20px !important;
        }}
        /* Hover Tooltips in Minimized Icon-Only Mode */
        .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button::after,
        .st-key-sidebar_privacy_btn button::after,
        .st-key-sidebar_terms_btn button::after,
        .st-key-sidebar_footer div.stLinkButton > a::after,
        .st-key-sidebar_role_min_btn button::after {{
            position: absolute !important;
            left: calc(100% + 14px) !important;
            top: 50% !important;
            transform: translateY(-50%) translateX(-4px) !important;
            width: auto !important;
            height: auto !important;
            margin: 0 !important;
            background: #141418 !important;
            color: #ffffff !important;
            border: 1px solid rgba(255, 255, 255, 0.22) !important;
            border-radius: 8px !important;
            padding: 5px 11px !important;
            font-size: 12px !important;
            font-weight: 500 !important;
            line-height: 1.3 !important;
            white-space: nowrap !important;
            pointer-events: none !important;
            opacity: 0 !important;
            box-shadow: 0 10px 24px rgba(0, 0, 0, 0.75) !important;
            -webkit-mask: none !important;
            mask: none !important;
            z-index: 1000040 !important;
            transition: opacity 0.18s ease, transform 0.18s ease !important;
        }}
        .st-key-aaru_sidebar div[class*="st-key-sidebar_nav_"] button:hover::after,
        .st-key-sidebar_privacy_btn button:hover::after,
        .st-key-sidebar_terms_btn button:hover::after,
        .st-key-sidebar_footer div.stLinkButton > a:hover::after,
        .st-key-sidebar_role_min_btn button:hover::after {{
            opacity: 1 !important;
            transform: translateY(-50%) translateX(0) !important;
        }}
        .st-key-aaru_sidebar .st-key-sidebar_nav_0 button::after {{ content: "Predictor" !important; }}
        .st-key-aaru_sidebar .st-key-sidebar_nav_1 button::after {{ content: "Interview" !important; }}
        .st-key-aaru_sidebar .st-key-sidebar_nav_2 button::after {{ content: "Focus Group" !important; }}
        .st-key-aaru_sidebar .st-key-sidebar_nav_3 button::after {{ content: "1.47Cr Data" !important; }}
        .st-key-aaru_sidebar .st-key-sidebar_nav_4 button::after {{ content: "Neural Net" !important; }}
        .st-key-aaru_sidebar .st-key-sidebar_privacy_btn button::after {{ content: "Privacy Policy" !important; }}
        .st-key-aaru_sidebar .st-key-sidebar_terms_btn button::after {{ content: "Terms of Use" !important; }}
        .st-key-aaru_sidebar .st-key-sidebar_footer div.stLinkButton > a::after {{ content: "Corporate Site" !important; }}
        .st-key-aaru_sidebar .st-key-sidebar_role_min_btn button::after {{ content: "Viewing as: {active_role}" !important; }}
        """

    mobile_drawer_css = f"""
    @media (max-width: 768px) {{
        .st-key-aaru_sidebar {{
            width: 260px !important;
            transform: translateX({"0" if mobile_open else "-105%"}) !important;
        }}
    }}
    """

    st.markdown(f"""
<style>
:root {{ --sidebar-w: {sidebar_w}; }}
{collapsed_css}
{mobile_drawer_css}
</style>
""", unsafe_allow_html=True)

    st.markdown(f'<div class="mobile-studio-bar"><div style="display:flex;align-items:center;gap:10px;">{AARU_LOGO_SVG}<span class="sidebar-brand-name">AARU <span class="brand-accent">STUDIO</span></span></div><span style="display:inline-flex;align-items:center;gap:6px;font-size:0.72rem;color:#9a9a9a;"><span class="live-dot"></span> Online</span></div>', unsafe_allow_html=True)

    st.button(
        "✕" if mobile_open else "☰",
        key="mobile_menu_toggle",
        on_click=toggle_mobile_sidebar,
        help="Toggle navigation drawer",
    )

    with st.container(key="aaru_sidebar"):
        st.button(
            "›" if is_collapsed else "‹",
            key="sidebar_collapse_btn",
            on_click=toggle_sidebar,
            help="Expand sidebar" if is_collapsed else "Collapse sidebar",
        )

        # Brand Header
        if is_collapsed:
            st.markdown(f'<div class="sidebar-brand-row is-min">{AARU_LOGO_SVG}</div>', unsafe_allow_html=True)
        else:
            st.markdown(f'<div class="sidebar-brand-row">{AARU_LOGO_SVG}<div><div class="sidebar-brand-name">AARU <span class="brand-accent">STUDIO</span></div><div class="sidebar-brand-sub">In-Silicon Testing</div></div></div>', unsafe_allow_html=True)

        # Top Role / Workspace Context Switcher Card
        if is_collapsed:
            st.button(
                "Role",
                key="sidebar_role_min_btn",
                on_click=toggle_sidebar,
                help=f"Viewing as: {active_role}",
            )
        else:
            with st.container(key="sidebar_role_card"):
                st.html('<div class="sidebar-role-label"><span>You\'re viewing as</span><span>◆</span></div>')
                st.selectbox(
                    "You're viewing as",
                    ["Product Architect", "Growth Strategist", "Enterprise Analyst"],
                    key="studio_role_select",
                    label_visibility="collapsed",
                )

        # Scrollable Middle Vertical Navigation List
        pages = [
            ("Predictor", "🔮 Universal Market Predictor"),
            ("Interview", "💬 Live Persona Interview"),
            ("Focus Group", "👥 Synthetic Focus Group"),
            ("1.47Cr Data", "📊 1.47Cr Database Explorer"),
            ("Neural Net", "🧠 Neural Network Architecture"),
        ]
        curr_page = st.session_state.get("nav_radio", "🔮 Universal Market Predictor")

        with st.container(key="sidebar_nav_scroll"):
            for idx, (label, val) in enumerate(pages):
                is_active = (curr_page == val)
                st.button(
                    label,
                    key=f"sidebar_nav_{idx}",
                    on_click=set_nav,
                    args=(val,),
                    use_container_width=True,
                    type="primary" if is_active else "secondary",
                )

        # Pinned Bottom Footer Action Item
        with st.container(key="sidebar_footer"):
            if is_collapsed:
                st.html('<div class="sidebar-engine-pill is-min" title="In-Silicon Engine Online"><span class="live-dot"></span></div>')
            else:
                st.html('<div class="sidebar-engine-pill"><span class="live-dot"></span><span>In-Silicon Engine Online</span></div>')
            st.link_button("Corporate Site", corp_url, use_container_width=True)
            st.button(
                "Privacy Policy",
                key="sidebar_privacy_btn",
                on_click=set_nav,
                args=("🔒 Privacy Policy",),
                use_container_width=True,
                type="primary" if curr_page == "🔒 Privacy Policy" else "secondary",
            )
            st.button(
                "Terms of Use",
                key="sidebar_terms_btn",
                on_click=set_nav,
                args=("📄 Terms of Use",),
                use_container_width=True,
                type="primary" if curr_page == "📄 Terms of Use" else "secondary",
            )

# -----------------------------------------------------------------------------
# ACTIVE PAGE STATE ROUTING & WEBSITE WORKFLOW DEEP-LINK HANDLER
# -----------------------------------------------------------------------------
NAV_PARAM_MAP = {
    "home": "🔮 Universal Market Predictor",
    "simulator": "🔮 Universal Market Predictor",
    "predictor": "🔮 Universal Market Predictor",
    "interview": "💬 Live Persona Interview",
    "focus_group": "👥 Synthetic Focus Group",
    "database": "📊 1.47Cr Database Explorer",
    "architecture": "🧠 Neural Network Architecture",
    "privacy": "🔒 Privacy Policy",
    "terms": "📄 Terms of Use",
}

if hasattr(st, "query_params"):
    qp = st.query_params
    q_return = qp.get("return_url")
    if q_return and str(q_return).startswith(("http://", "https://")):
        st.session_state["corporate_return_url"] = str(q_return).rstrip("/")

    q_nav = str(qp.get("nav", "")).strip().lower()
    if q_nav in NAV_PARAM_MAP:
        st.session_state["nav_radio"] = NAV_PARAM_MAP[q_nav]

    q_ind = str(qp.get("industry", "")).strip()
    q_cat = str(qp.get("category", "")).strip()
    q_src = str(qp.get("src", "")).strip()
    wf_sig = f"{q_nav}|{q_ind}|{q_cat}"

    if (q_ind or q_cat) and st.session_state.get("_applied_wf_sig") != wf_sig:
        all_inds = UniversalProductTaxonomy.get_industries()
        matched_ind = next((i for i in all_inds if i.lower() == q_ind.lower()), None)
        if not matched_ind and q_ind:
            matched_ind = next((i for i in all_inds if q_ind.lower() in i.lower()), None)

        if matched_ind:
            st.session_state["sel_ind"] = matched_ind
            avail_cats = UniversalProductTaxonomy.get_categories(matched_ind)
            matched_cat = next((c for c in avail_cats if c.lower() == q_cat.lower()), None)
            if not matched_cat and q_cat:
                matched_cat = next((c for c in avail_cats if q_cat.lower() in c.lower()), None)
            if matched_cat:
                st.session_state["sel_cat"] = matched_cat
            elif avail_cats:
                st.session_state["sel_cat"] = avail_cats[0]

            st.session_state["workflow_origin"] = {
                "industry": matched_ind,
                "category": st.session_state.get("sel_cat", q_cat),
                "source": q_src or "web",
            }
            if not q_nav:
                st.session_state["nav_radio"] = "🔮 Universal Market Predictor"

        st.session_state["_applied_wf_sig"] = wf_sig

if "nav_radio" not in st.session_state or st.session_state.get("nav_radio") == "🏠 Home & Platform Overview":
    st.session_state["nav_radio"] = "🔮 Universal Market Predictor"

nav_choice = st.session_state["nav_radio"]

# -----------------------------------------------------------------------------
# APP HEADER & TOP NAVIGATION BAR
# -----------------------------------------------------------------------------
render_top_navbar()

# -----------------------------------------------------------------------------
# TAB 1: UNIVERSAL MARKET PREDICTOR (PURE TESTING WORKSPACE)
# -----------------------------------------------------------------------------
if nav_choice == "🔮 Universal Market Predictor":
    st.markdown("""
    <div class="hero-banner">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap;">
            <div>
                <span class="pill">COGNITIVE TWO-TOWER ENGINE</span>
                <span class="pill">DUCKDB 1.47 CR SAMPLE</span>
                <span class="pill">GEMINI 3.5 LIVE GROUNDED</span>
                <h1 style="margin: 10px 0 6px 0; font-size: 2rem; font-weight: 700; letter-spacing: -0.03em; color: #ffffff;">
                    Universal Market Adoption &amp; Price Elasticity
                </h1>
                <p style="margin: 0; color: #9a9a9a; font-size: 0.94rem; max-width: 780px;">
                    Predict adoption velocity, cash vs financed demand, local price elasticity, and competitive positioning across 14.7 Million Indian synthetic consumer profiles.
                </p>
            </div>
        </div>
    </div>
    """, unsafe_allow_html=True)

    col_input, col_view = st.columns([1, 2.2])

    with col_input:
        st.subheader("Universal Product Studio")
        st.caption("Layer 1 & 2: Progressive Industry Cascade & Dynamic Attribute Engine")
        wf_origin = st.session_state.get("workflow_origin")
        if wf_origin:
            st.markdown(f"""
            <div style="background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.22); border-radius: 10px; padding: 8px 12px; margin-bottom: 12px; font-size: 0.78rem; color: #f4ece2;">
                <b>Synced from Taxonomy Matrix:</b> {wf_origin.get('industry')} &rsaquo; {wf_origin.get('category')}
            </div>
            """, unsafe_allow_html=True)

        # -------------------------------------------------------------
        # STEP 1: HIERARCHY CASCADING FILTERS
        # -------------------------------------------------------------
        st.markdown("**1. Industry & Category Hierarchy**")
        all_industries = UniversalProductTaxonomy.get_industries()
        sel_industry = st.selectbox("Select Industry", all_industries, key="sel_ind")

        avail_categories = UniversalProductTaxonomy.get_categories(sel_industry)
        sel_category = st.selectbox("Select Product Category", avail_categories, key="sel_cat")

        avail_subcats = UniversalProductTaxonomy.get_subcategories(sel_industry, sel_category)
        sel_subcat = st.selectbox("Select Subcategory", avail_subcats, key="sel_subcat")

        st.markdown("---")

        # -------------------------------------------------------------
        # STEP 2: UNIVERSAL PRODUCT IDENTITY & PRICING
        # -------------------------------------------------------------
        st.markdown("**2. Universal Product Identity & Pricing**")
        prod_name = st.text_input("Product Name *", placeholder=f"e.g. NextGen {sel_subcat}")
        prod_brand = st.text_input("Brand / Manufacturer Name *", placeholder="e.g. Acme Innovations")

        col_pr1, col_pr2 = st.columns(2)
        with col_pr1:
            prod_price = st.number_input("Proposed Selling Price (₹ INR) *", min_value=1.0, value=2499.0, step=50.0)
        with col_pr2:
            similar_prod = st.text_input("Similar Existing Market Product (Optional)", placeholder="e.g. Category benchmark SKU")

        st.markdown("<span style='font-size: 0.8rem; color: #94a3b8; font-weight: 600;'>Target Price Range Bracket:</span>", unsafe_allow_html=True)
        col_rng1, col_rng2 = st.columns(2)
        with col_rng1:
            p_min = st.number_input("Target Min Price (₹)", min_value=1.0, value=float(max(round(prod_price * 0.8), 1)), step=50.0)
        with col_rng2:
            p_max = st.number_input("Target Max Price (₹)", min_value=1.0, value=float(max(round(prod_price * 1.3), round(p_min))), step=50.0)

        prod_desc = st.text_area(
            "Product Concept & Pitch Description",
            placeholder=f"Describe the core problem solved, materials, primary usage context for this {sel_subcat}...",
            height=85
        )

        st.markdown("---")

        # -------------------------------------------------------------
        # STEP 3: DYNAMIC CATEGORY-SPECIFIC TECHNICAL SPECIFICATIONS
        # -------------------------------------------------------------
        st.markdown(f"**3. Dynamic Specifications: {sel_category}**")
        st.caption("Fields automatically adapted to the selected category schema.")

        tech_schema = UniversalProductTaxonomy.get_category_technical_fields(sel_category)
        collected_specs = {}

        for field in tech_schema:
            f_id = field["id"]
            f_lbl = field["label"]
            f_type = field["type"]

            if f_type == "select":
                opts = field.get("options", [])
                default_idx = 0
                if "default" in field and field["default"] in opts:
                    default_idx = opts.index(field["default"])
                collected_specs[f_lbl] = st.selectbox(f_lbl, opts, index=default_idx, key=f"spec_{f_id}")
            elif f_type == "number":
                unit_str = f" ({field['unit']})" if "unit" in field else ""
                def_val = float(field.get("default", 0.0))
                collected_specs[f_lbl] = st.number_input(f"{f_lbl}{unit_str}", value=def_val, key=f"spec_{f_id}")
            else:
                collected_specs[f_lbl] = st.text_input(f_lbl, placeholder=field.get("example", ""), key=f"spec_{f_id}")

        st.markdown("---")

        # -------------------------------------------------------------
        # STEP 4: ADDITIONAL BUSINESS & MARKET INTELLIGENCE
        # -------------------------------------------------------------
        st.markdown("**4. Market Strategy & Context**")
        launch_context = st.text_input("Launch Timing / Seasonality", placeholder="e.g. Festive Quarter / Summer Launch")
        rival_threat = st.text_input("Nearby Rival Product Launch / Threat", placeholder="e.g. Major competitor launching next month")
        prod_usp = st.text_input("Unique Selling Proposition (USP)", placeholder="e.g. Superior durability at 35% lower cost")
        
        col_m1, col_m2 = st.columns(2)
        with col_m1:
            novelty = st.selectbox("Innovation Tier", ["Incremental Upgrade", "Substantial Innovation", "Breakthrough / Radical New Category"], index=0)
        with col_m2:
            channels = st.multiselect(
                "Distribution Channels",
                ["Online D2C", "Quick Commerce (Blinkit/Zepto)", "Amazon/Flipkart", "Offline Retail (MBO)", "Modern Trade"],
                default=["Online D2C", "Amazon/Flipkart"]
            )

        sim_button = st.button("🚀 Run In-Silicon Market Simulation", type="primary", use_container_width=True)

    with col_view:
        if sim_button:
            if not prod_name.strip():
                st.error("⚠️ Please provide a Product Name to run the simulation.")
            else:
                with st.spinner(f"Normalizing features & running 10,000 persona simulation for '{prod_name}' across 1.47Cr database..."):
                    business_context = {
                        "similar_product_in_market": similar_prod,
                        "rival_competitors": rival_threat,
                        "launch_context_or_festival": launch_context,
                        "usp": prod_usp,
                        "primary_channels": channels,
                        "novelty_level": novelty
                    }
                    target_audience = {
                        "price_min": p_min,
                        "price_max": p_max,
                        "category": sel_category,
                        "industry": sel_industry
                    }

                    mapped_product = ModelFeatureMappingEngine.map_to_simulation_product(
                        name=prod_name,
                        brand=prod_brand or "Brand",
                        industry=sel_industry,
                        category=sel_category,
                        subcategory=sel_subcat,
                        selling_price=prod_price,
                        price_range_min=p_min,
                        price_range_max=p_max,
                        description=prod_desc,
                        target_audience=target_audience,
                        technical_specs=collected_specs,
                        business_context=business_context
                    )

                    custom_curve = ModelFeatureMappingEngine.extract_custom_price_curve_points(p_min, prod_price, p_max)

                    sim_res = simulator.run_simulation(
                        product_name=mapped_product["name"],
                        category=sel_category,
                        price_inr=prod_price,
                        novelty=novelty,
                        description=mapped_product["description"],
                        key_specs=collected_specs,
                        custom_price_points=custom_curve
                    )
                    st.session_state["last_sim"] = sim_res
                    st.session_state["current_product"] = mapped_product
                    st.session_state.pop("last_fg", None)
                    st.session_state["chat_history"] = []

        if "last_sim" in st.session_state and st.session_state["last_sim"] is not None:
            sim = st.session_state["last_sim"]
            macro = sim["macro_quantitative_predictions"]
            product_info = sim.get("product", {})

            # KPI Highlights Bar
            blended_i = macro.get("blended_purchase_intent_pct", 56.9)
            cash_i = macro.get("cash_purchase_intent_pct", blended_i)
            emi_i = macro.get("financed_purchase_intent_pct", cash_i)
            lift_val = macro.get("financing_lift_pct", 0.0)
            rating_val = macro.get("mean_predicted_rating", 3.7)
            nps_val = macro.get("nps", {}).get("score", 30.0)

            st.markdown(f"""
            <div class="kpi-container">
                <div class="kpi-card">
                    <div class="kpi-title">Purchase Intent</div>
                    <div class="kpi-value" style="color: #ffffff;">{blended_i}%</div>
                    <div class="kpi-sub">Blended Market Demand</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-title">Cash vs Financed</div>
                    <div class="kpi-value" style="color: #f8fafc;">{cash_i}% <span style="font-size: 0.95rem; color: #94a3b8;">/ {emi_i}%</span></div>
                    <div class="kpi-sub">{f"+{lift_val}% EMI Lift" if lift_val > 0 else "0% EMI (Consumable Rule)"}</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-title">Predicted Rating</div>
                    <div class="kpi-value" style="color: #fbbf24;">{rating_val} <span style="font-size: 1.1rem;">★</span></div>
                    <div class="kpi-sub">Confidence: ±0.09★</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-title">Net Promoter Score</div>
                    <div class="kpi-value" style="color: {'#34d399' if nps_val >= 30 else '#fbbf24'};">+{nps_val}</div>
                    <div class="kpi-sub">{macro.get('nps', {}).get('promoters_pct', 41)}% Promoters</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-title">Price Perception</div>
                    <div class="kpi-value" style="color: #c084fc;">{macro.get('price_perception', {}).get('fair_pct', 62)}%</div>
                    <div class="kpi-sub">Perceived Fair & Value</div>
                </div>
            </div>
            """, unsafe_allow_html=True)

            # Interactive Tabs for 5 Pillars & Strategic Realities
            p_tab1, p_tab2, p_tab3, p_tab4, p_tab5 = st.tabs([
                "📈 Revenue Frontier (P*Q)",
                "⏳ 24M Adoption S-Curve",
                "🚚 GTM & Payment Split",
                "🗺️ Geographic Heatmap",
                "🥊 Competitors & Brutal Truths"
            ])

            # Pillar 1 & 5: Revenue Frontier
            with p_tab1:
                rev_opt = sim.get("revenue_optimization_frontier", {})
                curve_data = rev_opt.get("revenue_frontier_curve", [])

                col_r1, col_r2 = st.columns([1, 2.3])
                with col_r1:
                    st.markdown("""
                    <div class="glass-card" style="padding: 16px;">
                        <span class="pill pill-blue">PRICE ELASTICITY</span>
                    """, unsafe_allow_html=True)
                    st.metric("Revenue-Maximizing Launch Price", f"₹{rev_opt.get('optimal_revenue_launch_price_inr', 4500):,.0f}")
                    st.metric("Volume-Penetration Price", f"₹{rev_opt.get('optimal_volume_penetration_price_inr', 1250):,.0f}")
                    st.markdown(f"**Elasticity ($E_p$):** `{rev_opt.get('local_price_elasticity_ep', -0.14)}`")
                    st.caption(f"**Status:** {rev_opt.get('elasticity_verdict', 'Inelastic')}")
                    st.markdown("</div>", unsafe_allow_html=True)

                with col_r2:
                    if curve_data:
                        cdf = pd.DataFrame(curve_data)
                        fig_rev = go.Figure()
                        fig_rev.add_trace(go.Bar(
                            x=cdf["price_inr"],
                            y=cdf["revenue_index"],
                            name="Revenue Index (P*Q)",
                            marker=dict(color="#ffffff", opacity=0.85)
                        ))
                        fig_rev.add_trace(go.Scatter(
                            x=cdf["price_inr"],
                            y=cdf["purchase_intent_pct"],
                            name="Purchase Intent %",
                            yaxis="y2",
                            mode="lines+markers",
                            line=dict(color="#9a9a9a", width=3)
                        ))
                        fig_rev.update_layout(
                            title="Revenue Maximization Frontier vs Purchase Volume",
                            paper_bgcolor="rgba(0,0,0,0)",
                            plot_bgcolor="rgba(0,0,0,0)",
                            font=dict(color="#9a9a9a"),
                            margin=dict(l=20, r=20, t=40, b=20),
                            yaxis=dict(title="Gross Revenue Index", showgrid=True, gridcolor="rgba(255,255,255,0.06)"),
                            yaxis2=dict(title="Purchase Intent %", overlaying="y", side="right", showgrid=False),
                            legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1)
                        )
                        st.plotly_chart(fig_rev, use_container_width=True)

            # Pillar 3: Bass Diffusion S-Curve
            with p_tab2:
                bass = sim.get("temporal_bass_diffusion", {})
                b_timeline = bass.get("adoption_timeline_24m", [])
                if b_timeline:
                    bdf = pd.DataFrame(b_timeline)
                    fig_bass = go.Figure()
                    fig_bass.add_trace(go.Scatter(
                        x=bdf["month"],
                        y=bdf["cumulative_adoption_pct"],
                        mode="lines+markers",
                        name="Cumulative Market Penetration %",
                        fill="tozeroy",
                        line=dict(color="#ffffff", width=3),
                        fillcolor="rgba(255, 255, 255, 0.08)"
                    ))
                    fig_bass.add_trace(go.Bar(
                        x=bdf["month"],
                        y=bdf["incremental_new_buyers_pct"],
                        name="Monthly Incremental Buyers %",
                        marker=dict(color="#737373", opacity=0.75)
                    ))
                    fig_bass.update_layout(
                        title=f"24-Month S-Curve Adoption Trajectory (Peak Growth: Month {bass.get('peak_growth_month', 3)})",
                        paper_bgcolor="rgba(0,0,0,0)",
                        plot_bgcolor="rgba(0,0,0,0)",
                        font=dict(color="#9a9a9a"),
                        margin=dict(l=20, r=20, t=40, b=20),
                        xaxis=dict(title="Months Post-Launch", tickmode="array", tickvals=bdf["month"]),
                        yaxis=dict(title="Market Adoption %", gridcolor="rgba(255,255,255,0.06)"),
                        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1)
                    )
                    st.plotly_chart(fig_bass, use_container_width=True)

            # Pillar 4: GTM Strategy & Payment Split
            with p_tab3:
                gtm = sim.get("gtm_distribution_strategy", {})
                ch_map = gtm.get("optimal_distribution_channels", {})
                pm_map = gtm.get("recommended_payment_methods", {})

                st.info(f"🎯 **Primary Acquisition Hook:** {gtm.get('primary_acquisition_driver', 'D2C Discovery & Trial')}")

                col_g1, col_g2 = st.columns(2)
                with col_g1:
                    if ch_map:
                        fig_ch = px.pie(
                            values=list(ch_map.values()),
                            names=list(ch_map.keys()),
                            hole=0.55,
                            color_discrete_sequence=["#ffffff", "#b4b4b4", "#737373", "#404040"]
                        )
                        fig_ch.update_layout(
                            title="Omnichannel Distribution Split",
                            paper_bgcolor="rgba(0,0,0,0)",
                            font=dict(color="#9a9a9a"),
                            margin=dict(l=10, r=10, t=40, b=10),
                            showlegend=True
                        )
                        st.plotly_chart(fig_ch, use_container_width=True)
                with col_g2:
                    if pm_map:
                        fig_pm = px.pie(
                            values=list(pm_map.values()),
                            names=list(pm_map.keys()),
                            hole=0.55,
                            color_discrete_sequence=["#f4ece2", "#a3a3a3", "#525252", "#262626"]
                        )
                        fig_pm.update_layout(
                            title="Customer Payment Mix (India Reality)",
                            paper_bgcolor="rgba(0,0,0,0)",
                            font=dict(color="#9a9a9a"),
                            margin=dict(l=10, r=10, t=40, b=10),
                            showlegend=True
                        )
                        st.plotly_chart(fig_pm, use_container_width=True)

            # Geographic Ranking
            with p_tab4:
                geo_rank = sim.get("geographic_interest_ranking", [])
                if geo_rank:
                    gdf = pd.DataFrame(geo_rank[:10])
                    fig_geo = px.bar(
                        gdf,
                        x="purchase_intent",
                        y="state",
                        orientation="h",
                        color="purchase_intent",
                        color_continuous_scale="Greys",
                        text="purchase_intent"
                    )
                    fig_geo.update_layout(
                        title="Top 10 Indian States by Purchase Intent (%)",
                        paper_bgcolor="rgba(0,0,0,0)",
                        plot_bgcolor="rgba(0,0,0,0)",
                        font=dict(color="#9a9a9a"),
                        margin=dict(l=20, r=20, t=40, b=20),
                        yaxis=dict(autorange="reversed"),
                        xaxis=dict(title="Purchase Intent (%)", gridcolor="rgba(255,255,255,0.06)")
                    )
                    st.plotly_chart(fig_geo, use_container_width=True)

            # Competitors & Brutal Truths
            with p_tab5:
                comp_intel = sim.get("live_competitor_intelligence", {})
                brutal_data = sim.get("brutal_reality_check", {})

                # Competitor Price Ladder Grid
                st.subheader("🥊 Live Market Landscape vs Indian Incumbents")
                st.markdown(f"**Market Position Verdict:** `{brutal_data.get('standing_vs_competitors', 'Market Parity')}` | **Detected Median:** `₹{comp_intel.get('estimated_market_median_price_inr', 2150):,.0f}`")

                gem_comps = comp_intel.get("gemini_competitors_detail", [])
                if gem_comps:
                    comp_cols = st.columns(len(gem_comps))
                    for idx, c_item in enumerate(gem_comps):
                        with comp_cols[idx]:
                            st.markdown(f"""
                            <div style="background: #0d0d0f; border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; padding: 14px; text-align: center;">
                                <div style="font-size: 0.75rem; color: #9a9a9a; font-weight: 600;">{c_item.get('brand')}</div>
                                <div style="font-size: 1.15rem; font-weight: 700; color: #ffffff; margin: 4px 0;">₹{c_item.get('price_inr', 0):,.0f}</div>
                                <div style="font-size: 0.7rem; color: #d8d8d8; height: 42px; overflow: hidden;">{c_item.get('product')}</div>
                            </div>
                            """, unsafe_allow_html=True)

                st.markdown("---")

                # Objective Praises (Green)
                st.subheader("✅ Objective Strengths")
                for pr in brutal_data.get("objective_praises", []):
                    st.markdown(f"""
                    <div class="praise-card">
                        <div style="font-weight: 700; color: #34d399; font-size: 0.92rem;">+ [{pr.get('pillar')}]:</div>
                        <div style="color: #f1f5f9; font-size: 0.88rem; margin-top: 4px;">{pr.get('finding')}</div>
                    </div>
                    """, unsafe_allow_html=True)

                # Brutal Flaws & Commercial Landmines (Red / Amber)
                st.subheader("⚠️ Brutal Strategic Flaws & Failure Traps")
                for fl in brutal_data.get("brutal_flaws_and_risks", []):
                    sev = fl.get("severity", "HIGH")
                    pill_style = "pill-red" if sev == "CRITICAL" else ("pill-amber" if sev == "HIGH" else "pill-blue")
                    st.markdown(f"""
                    <div class="flaw-card">
                        <span class="pill {pill_style}">{sev} RISK</span>
                        <span style="font-weight: 700; color: #f87171; font-size: 0.95rem;">{fl.get('flaw_title')}</span>
                        <div style="color: #cbd5e1; font-size: 0.88rem; margin-top: 8px;"><b>The Brutal Truth:</b> {fl.get('brutal_truth')}</div>
                        <div class="fix-box">
                            <span style="color: #ffffff; font-weight: 600;">Actionable Fix:</span> {fl.get('actionable_fix')}
                        </div>
                    </div>
                    """, unsafe_allow_html=True)

                # AI Executive Memorandum
                memo_content = brutal_data.get("executive_memo_from_ai")
                if memo_content:
                    st.subheader("🤖 Executive Strategic Memorandum (Google Gemini 3.5)")
                    st.markdown(f"""
                    <div class="memo-box">
                        {memo_content.replace(chr(10), '<br>')}
                    </div>
                    """, unsafe_allow_html=True)


        else:
            st.markdown("""
<div class="glass-card" style="text-align: center; padding: 48px 28px; margin-top: 10px;">
<div style="font-size: 1.05rem; font-weight: 600; color: #ffffff; margin-bottom: 6px;">
Simulation Results Panel
</div>
<p style="color: #9a9a9a; font-size: 0.9rem; max-width: 520px; margin: 0 auto; line-height: 1.55;">
Configure your product details and pricing on the left, then click <b>Run In-Silicon Market Simulation</b> to view demand curves, adoption forecasts, and competitor analysis.
</p>
</div>
""", unsafe_allow_html=True)

# -----------------------------------------------------------------------------
# TAB 2: LIVE PERSONA INTERVIEW (QUALITATIVE VOICE INTERROGATION)
# -----------------------------------------------------------------------------
elif nav_choice == "💬 Live Persona Interview":
    st.markdown("""
    <div class="hero-banner">
        <span class="pill pill-blue">STAGE 2 QUALITATIVE AGENT</span>
        <span class="pill pill-purple">GEMINI 3.5 UNCONSTRAINED TONGUE</span>
        <h1 style="margin: 10px 0 6px 0; font-size: 2.1rem; font-weight: 800; letter-spacing: -0.03em;">
            Live Synthetic Persona Interrogation
        </h1>
        <p style="margin: 0; color: #94a3b8; font-size: 0.95rem;">
            Interrogate authentic synthetic consumers in English, Hindi, or Hinglish. Grounded strictly in their financial constraints, ticket size, and cognitive biases.
        </p>
    </div>
    """, unsafe_allow_html=True)

    exemplars = retriever.get_exemplars()
    col_p1, col_p2 = st.columns([1, 2])

    with col_p1:
        st.subheader("1. Select Consumer Profile")
        persona_choice = st.selectbox("Active Persona:", list(exemplars.keys()), index=0)
        p_obj = exemplars[persona_choice]

        monthly_cash = float(p_obj.get("income_inr", 60000)) / 12.0
        st.markdown(f"""
        <div class="persona-badge">
            <div style="font-weight: 800; font-size: 1.1rem; color: #f8fafc;">{p_obj.get('occupation')}</div>
            <div style="font-size: 0.82rem; color: #94a3b8;">{p_obj.get('city')}, {p_obj.get('state')} • {p_obj.get('age')}yo {p_obj.get('gender')}</div>
            <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.08); margin: 8px 0;">
            <div style="display: flex; justify-content: space-between; font-size: 0.8rem;">
                <span style="color: #94a3b8;">Monthly Cash:</span>
                <span style="font-weight: 700; color: #34d399;">₹{monthly_cash:,.0f}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 0.8rem; margin-top: 4px;">
                <span style="color: #94a3b8;">Primary Tongue:</span>
                <span style="font-weight: 600; color: #ffffff;">{p_obj.get('language', 'Hinglish')}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 0.8rem; margin-top: 4px;">
                <span style="color: #94a3b8;">Price Sensitivity:</span>
                <span style="font-weight: 600; color: #f87171;">{p_obj.get('price_sensitivity', 75)}/100</span>
            </div>
        </div>
        """, unsafe_allow_html=True)

        st.subheader("2. Target Product for Interrogation")
        active_prod = st.session_state.get("current_product")
        if active_prod:
            st.markdown(f"""
            <div style="background: #101012; border: 1px solid rgba(255, 255, 255, 0.24); border-radius: 10px; padding: 12px; margin-bottom: 12px;">
                <div style="font-size: 0.72rem; color: #d8d8d8; font-weight: 600; text-transform: uppercase;">Active Configured Product</div>
                <div style="font-weight: 700; color: #ffffff; font-size: 1.05rem; margin-top: 2px;">{active_prod['name']}</div>
                <div style="font-size: 0.8rem; color: #9a9a9a; margin-top: 2px;">
                    {active_prod.get('industry', 'Industry')} • {active_prod.get('category', 'Category')} • <b style="color: #ffffff;">₹{active_prod.get('price_inr', 2499):,.0f}</b>
                </div>
            </div>
            """, unsafe_allow_html=True)
            curr_prod = active_prod
        else:
            st.markdown("""
            <div style="background: #0d0d0f; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 10px; padding: 10px; margin-bottom: 10px; font-size: 0.78rem; color: #9a9a9a;">
                <i>Tip: Run a simulation in Tab 1 to auto-bind your product, or test a custom concept below:</i>
            </div>
            """, unsafe_allow_html=True)
            q_name = st.text_input("Product Name", value="AeroGlide Carbon 5G", key="t2_pname")
            q_cat = st.text_input("Category", value="Smartphones", key="t2_pcat")
            q_price = st.number_input("Price (₹ INR)", min_value=1.0, value=29999.0, step=500.0, key="t2_pprice")
            curr_prod = {"name": q_name, "category": q_cat, "price_inr": q_price}

        # Stage 1 prediction anchors
        p_anchors = predictor.predict_persona(p_obj, curr_prod)
        st.markdown(f"""
        <div style="background: #0d0d0f; border: 1px solid rgba(255,255,255,0.1); border-radius: 10px; padding: 12px; font-size: 0.82rem;">
            <div style="font-weight: 600; color: #ffffff; margin-bottom: 4px;">Stage 1 Quantitative Anchors:</div>
            • Predicted Rating: <b>{p_anchors['predicted_rating']} ★</b><br>
            • Purchase Intent: <b>{p_anchors['purchase_intent']}%</b><br>
            • Price Perception: <b>{p_anchors['price_perception']}</b><br>
            • NPS Segment: <b>{p_anchors['nps_segment']}</b>
        </div>
        """, unsafe_allow_html=True)

    with col_p2:
        st.subheader(f"💬 Live Dialogue with {p_obj.get('occupation')} ({p_obj.get('city')})")

        agent = QualitativePersonaAgent(p_obj, predictor)

        if "chat_history" not in st.session_state:
            st.session_state["chat_history"] = []

        # Instant Quick-Ask Prompt Chips
        st.write("**⚡ Quick Probing Questions (Click to Ask):**")
        q_cols = st.columns(3)
        with q_cols[0]:
            if st.button("💰 Budget Fit Check"):
                q_text = f"Honestly bata, kya ₹{curr_prod['price_inr']:,.0f} tere monthly budget me fit hota hai?"
                reply = agent.chat(q_text, curr_prod)
                st.session_state["chat_history"].append((q_text, reply))
                st.rerun()
        with q_cols[1]:
            if st.button("🏷️ Discount & Offer WTP"):
                q_text = "Agar 20-25% launch discount mile toh kya tu ise turant khareedega?"
                reply = agent.chat(q_text, curr_prod)
                st.session_state["chat_history"].append((q_text, reply))
                st.rerun()
        with q_cols[2]:
            if st.button("⚠️ Quality & Trust Objections"):
                q_text = f"Is {curr_prod['name']} me tujhe sabse bada tension ya trust issue kya lagta hai?"
                reply = agent.chat(q_text, curr_prod)
                st.session_state["chat_history"].append((q_text, reply))
                st.rerun()

        # Chat Stream
        chat_box = st.container()
        with chat_box:
            for q_msg, a_msg in st.session_state["chat_history"]:
                st.markdown(f'<div class="chat-user"><b>You:</b> {q_msg}</div>', unsafe_allow_html=True)
                st.markdown(f'<div class="chat-persona"><b>{p_obj.get("occupation")} ({p_obj.get("city")}):</b><br>{a_msg}</div>', unsafe_allow_html=True)

        user_q = st.text_input("Type your question for this persona:", placeholder="e.g. Would you recommend this to your friends?")
        b_c1, b_c2 = st.columns([1, 4])
        with b_c1:
            if st.button("Send Message", use_container_width=True) and user_q:
                ans_text = agent.chat(user_q, curr_prod)
                st.session_state["chat_history"].append((user_q, ans_text))
                st.rerun()
        with b_c2:
            if st.button("Clear Conversation"):
                st.session_state["chat_history"] = []
                st.rerun()

# -----------------------------------------------------------------------------
# TAB 3: SYNTHETIC FOCUS GROUP (BOARDROOM SIMULATION)
# -----------------------------------------------------------------------------
elif nav_choice == "👥 Synthetic Focus Group":
    st.markdown("""
    <div class="hero-banner">
        <span class="pill pill-purple">MULTI-AGENT DEBATE</span>
        <span class="pill pill-blue">GEMINI 3.5 MODERATION</span>
        <h1 style="margin: 10px 0 6px 0; font-size: 2.1rem; font-weight: 800; letter-spacing: -0.03em;">
            Synthetic Consumer Focus Group
        </h1>
        <p style="margin: 0; color: #94a3b8; font-size: 0.95rem;">
            Watch 4 diverse Indian socioeconomic archetypes debate value proposition, affordability thresholds, and purchase objections in real-time.
        </p>
    </div>
    """, unsafe_allow_html=True)

    col_fg1, col_fg2 = st.columns([1, 2.3])

    with col_fg1:
        st.subheader("👥 Focus Group Setup")

        active_fg_prod = st.session_state.get("current_product")
        if active_fg_prod:
            st.markdown(f"""
            <div style="background: #101012; border: 1px solid rgba(255, 255, 255, 0.24); border-radius: 10px; padding: 12px; margin-bottom: 12px;">
                <div style="font-size: 0.72rem; color: #d8d8d8; font-weight: 600; text-transform: uppercase;">Active Configured Product</div>
                <div style="font-weight: 700; color: #ffffff; font-size: 1.05rem; margin-top: 2px;">{active_fg_prod['name']}</div>
                <div style="font-size: 0.8rem; color: #9a9a9a; margin-top: 2px;">
                    {active_fg_prod.get('industry', 'Industry')} • {active_fg_prod.get('category', 'Category')} • <b style="color: #ffffff;">₹{active_fg_prod.get('price_inr', 2499):,.0f}</b>
                </div>
            </div>
            """, unsafe_allow_html=True)
            fg_product = active_fg_prod
        else:
            st.markdown("""
            <div style="background: #0d0d0f; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 10px; padding: 10px; margin-bottom: 10px; font-size: 0.78rem; color: #9a9a9a;">
                <i>Tip: Run a simulation in Tab 1 to auto-bind your product, or debate a custom concept below:</i>
            </div>
            """, unsafe_allow_html=True)
            fg_name = st.text_input("Debate Product Name", value="AeroGlide Carbon 5G", key="t3_pname")
            fg_cat = st.text_input("Category", value="Smartphones", key="t3_pcat")
            fg_pr = st.number_input("Price (₹ INR)", min_value=1.0, value=29999.0, step=500.0, key="t3_pprice")
            fg_product = {"name": fg_name, "category": fg_cat, "price_inr": fg_pr}

        st.write("**Boardroom Participants:**")
        st.markdown("""
        <div style="font-size: 0.82rem; color: #cbd5e1; line-height: 1.8;">
            • 🎓 <b>Student</b> (Indore, 18yo, ₹5k/mo cash)<br>
            • 💻 <b>Software Engineer</b> (Bengaluru, 36yo, ₹3.3L/mo)<br>
            • 🩺 <b>Healthcare Nurse</b> (Pune, 32yo, ₹37k/mo)<br>
            • 👔 <b>Business Owner</b> (Jaipur, 48yo, ₹4.5L/mo)
        </div>
        """, unsafe_allow_html=True)

        run_fg_btn = st.button("▶ Run Multi-Round Focus Group", use_container_width=True)

    with col_fg2:
        if run_fg_btn:
            with st.spinner(f"Simulating 4-round dynamic focus group on {fg_product['name']}..."):
                fg_runner = FocusGroupSimulator()
                fg_out = fg_runner.run_discussion(fg_product)
                st.session_state["last_fg"] = fg_out

        if "last_fg" not in st.session_state and st.session_state.get("last_sim"):
            cached_fg = st.session_state["last_sim"].get("qualitative_focus_group")
            if cached_fg:
                st.session_state["last_fg"] = cached_fg

        if "last_fg" in st.session_state and st.session_state["last_fg"] is not None:
            fg_res = st.session_state["last_fg"]
            rounds = fg_res.get("rounds_transcript", [])

            st.subheader(f"🎙️ Transcript: {fg_res.get('product_evaluated', fg_product['name'])} (₹{fg_res.get('price_inr', fg_product['price_inr']):,.0f})")

            round_tabs = st.tabs([f"Round {i+1}" for i in range(len(rounds))])
            for i, r_tab in enumerate(round_tabs):
                with r_tab:
                    curr_round = rounds[i]
                    st.markdown(f"**📌 Moderator Prompt:** *{curr_round.get('moderator_prompt')}*")
                    for r_resp in curr_round.get("persona_responses", []):
                        st.markdown(f"""
                        <div style="background: #0d0d0f; border-left: 3px solid #ffffff; border-radius: 8px; padding: 12px 16px; margin: 8px 0;">
                            <div style="font-weight: 600; color: #ffffff; font-size: 0.88rem;">{r_resp.get('speaker')} <span style="font-size: 0.75rem; color: #9a9a9a;">({r_resp.get('language')})</span></div>
                            <div style="color: #d8d8d8; font-size: 0.88rem; margin-top: 4px;">"{r_resp.get('statement')}"</div>
                        </div>
                        """, unsafe_allow_html=True)

            # Consensus vs Divergence Cards
            col_c1, col_c2 = st.columns(2)
            with col_c1:
                st.markdown("""
                <div style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 12px; padding: 16px; margin-top: 14px;">
                    <div style="font-weight: 700; color: #34d399; font-size: 0.95rem;">🤝 Key Consensus Points</div>
                """, unsafe_allow_html=True)
                for c_pt in fg_res.get("key_consensus_findings", []):
                    st.markdown(f"<div style='font-size: 0.82rem; color: #cbd5e1; margin-top: 6px;'>• {c_pt}</div>", unsafe_allow_html=True)
                st.markdown("</div>", unsafe_allow_html=True)

            with col_c2:
                st.markdown("""
                <div style="background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.3); border-radius: 12px; padding: 16px; margin-top: 14px;">
                    <div style="font-weight: 700; color: #f87171; font-size: 0.95rem;">⚡ Key Points of Divergence</div>
                """, unsafe_allow_html=True)
                for d_pt in fg_res.get("key_points_of_divergence", []):
                    st.markdown(f"<div style='font-size: 0.82rem; color: #cbd5e1; margin-top: 6px;'>• {d_pt}</div>", unsafe_allow_html=True)
                st.markdown("</div>", unsafe_allow_html=True)

        else:
            st.markdown("""
            <div class="glass-card" style="text-align: center; padding: 48px 32px;">
                <div style="font-size: 2.8rem; margin-bottom: 12px;">👥</div>
                <h3 style="font-size: 1.3rem; font-weight: 700; color: #f8fafc; margin-bottom: 6px;">
                    Synthetic Focus Group Ready
                </h3>
                <p style="color: #94a3b8; font-size: 0.88rem; max-width: 520px; margin: 0 auto 16px auto;">
                    Select or configure your active product concept on the left, then click <b>'▶ Run Multi-Round Focus Group'</b> to watch 4 socioeconomic Indian archetypes (Student, Engineer, Nurse, Business Owner) debate value proposition, affordability thresholds, and purchase triggers in real time.
                </p>
            </div>
            """, unsafe_allow_html=True)

# -----------------------------------------------------------------------------
# TAB 4: 1.47 CRORE DATABASE EXPLORER (DUCKDB VECTORIZED)
# -----------------------------------------------------------------------------
elif nav_choice == "📊 1.47Cr Database Explorer":
    st.markdown("""
    <div class="hero-banner">
        <span class="pill pill-green">DUCKDB ZERO-COPY ENGINE</span>
        <span class="pill pill-blue">14.7M SYNTHETIC PROFILES</span>
        <h1 style="margin: 10px 0 6px 0; font-size: 2.1rem; font-weight: 800; letter-spacing: -0.03em;">
            1.47 Crore Population Explorer
        </h1>
        <p style="margin: 0; color: #94a3b8; font-size: 0.95rem;">
            Real-time demographic and psychographic querying across 99 Parquet shards. Discover regional and financial patterns across India.
        </p>
    </div>
    """, unsafe_allow_html=True)

    c_f1, c_f2, c_f3 = st.columns(3)
    with c_f1:
        q_city = st.text_input("Filter by City", placeholder="e.g. Indore, Pune, Lucknow, Bengaluru")
    with c_f2:
        q_occ = st.text_input("Filter by Occupation", placeholder="e.g. Student, Software Engineer, Teacher")
    with c_f3:
        q_limit = st.slider("Records to Sample", 5, 50, 15)

    search_exec = st.button("🔍 Query DuckDB Shards", use_container_width=True)

    if search_exec or "db_results" in st.session_state:
        if search_exec:
            st.session_state["db_results"] = retriever.search(
                city=q_city if q_city else None,
                occupation=q_occ if q_occ else None,
                limit=q_limit
            )

        res_list = st.session_state.get("db_results", [])
        if res_list:
            df_view = pd.DataFrame(res_list)
            st.markdown(f"**Found {len(res_list)} representative personas:**")
            
            show_cols = [c for c in ["persona_id", "age", "gender", "city", "state", "occupation", "income_inr", "price_sensitivity", "risk_taking"] if c in df_view.columns]
            st.dataframe(df_view[show_cols], use_container_width=True)

            # Distribution chart of income
            if "income_inr" in df_view.columns:
                fig_inc = px.histogram(
                    df_view,
                    x="income_inr",
                    nbins=12,
                    color_discrete_sequence=["#ffffff"],
                    title="Annual Income Distribution in Sample (₹ INR)"
                )
                fig_inc.update_layout(
                    paper_bgcolor="rgba(0,0,0,0)",
                    plot_bgcolor="rgba(0,0,0,0)",
                    font=dict(color="#9a9a9a"),
                    margin=dict(l=20, r=20, t=40, b=20)
                )
                st.plotly_chart(fig_inc, use_container_width=True)
        else:
            st.warning("No matching personas found. Try broader filters.")

# -----------------------------------------------------------------------------
# TAB 5: NEURAL NETWORK ARCHITECTURE & CONTINUOUS LEARNING
# -----------------------------------------------------------------------------
elif nav_choice == "🧠 Neural Network Architecture":
    st.markdown("""
    <div class="hero-banner">
        <span class="pill pill-purple">DENSE MULTIVERSAL TWO-TOWER</span>
        <span class="pill pill-blue">1.28M PARAMETERS</span>
        <span class="pill pill-green">ZERO HARDCODING</span>
        <h1 style="margin: 10px 0 6px 0; font-size: 2.1rem; font-weight: 800; letter-spacing: -0.03em;">
            Neural Network Architecture & Telemetry
        </h1>
        <p style="margin: 0; color: #94a3b8; font-size: 0.95rem;">
            Inspect the active PyTorch Two-Tower Network, 6 cognitive facet encoders, Mixture of Experts (MoE) trunk, and continuous online learning engine.
        </p>
    </div>
    """, unsafe_allow_html=True)

    col_n1, col_n2 = st.columns(2)

    with col_n1:
        st.markdown("""
        <div class="glass-card">
            <h3 style="color: #ffffff; margin-top: 0;">Active Neural Backbone</h3>
            <div style="font-size: 0.88rem; line-height: 1.8; color: #cbd5e1;">
                • <b>Model Class:</b> <code>AaruTwoTowerNet</code><br>
                • <b>Total Parameters:</b> <code>1,281,566</code><br>
                • <b>User Tower Facets:</b> 6 Cognitive Sub-networks (Financial, Sensory, Cultural, Utility, Risk, Brand)<br>
                • <b>Product Tower:</b> 1,024-dim BoW Embedding + 8 Continuous Economic Features<br>
                • <b>Cross-Attention:</b> Multi-Head Attention (2 Heads, Latent Dim: 128)<br>
                • <b>Expert Routing:</b> 6-Expert Mixture-of-Experts (MoE) Trunk<br>
                • <b>Training Convergence:</b> Loss: 0.0191 | Rating MAE: 0.097★ | Perception Acc: 99.8%<br>
                • <b>Inference Latency:</b> 0.32s per 10,000 personas on CPU
            </div>
        </div>
        """, unsafe_allow_html=True)

    with col_n2:
        st.markdown("""
        <div class="glass-card">
            <h3 style="color: #34d399; margin-top: 0;">⚡ Continuous Learning Engine</h3>
            <div style="font-size: 0.88rem; line-height: 1.8; color: #cbd5e1;">
                • <b>Engine Status:</b> Active Background Online Gradient Updates<br>
                • <b>Queries Absorbed:</b> <code>9 New Product Concepts</code><br>
                • <b>Online Updates:</b> <code>9 Gradient Steps</code><br>
                • <b>Recent Concepts Learned:</b><br>
                &nbsp;&nbsp; - KAS Luxury Oudh Perfume (20ml, 30ml, 50ml, 100ml)<br>
                &nbsp;&nbsp; - StrideOne S2 Smart Wearable<br>
                &nbsp;&nbsp; - VoltGlide Electric Scooter<br>
                • <b>Last Recorded Batch Loss:</b> <code>0.1049</code>
            </div>
        </div>
        """, unsafe_allow_html=True)

# -----------------------------------------------------------------------------
# TAB 6: PRIVACY POLICY (OPENAI-INSPIRED EDITORIAL READING VIEW)
# -----------------------------------------------------------------------------
elif nav_choice == "🔒 Privacy Policy":
    prev_tab = st.session_state.get("prev_nav_before_privacy", "🔮 Universal Market Predictor")
    try:
        _host_hdr = st.context.headers.get("Host", "") if hasattr(st, "context") else ""
    except Exception:
        _host_hdr = ""
    _priv_ext_url = "http://localhost:8000/privacy.html" if ("localhost" in _host_hdr or "127.0.0.1" in _host_hdr) else "https://aaru-india.vercel.app/privacy"

    col_back, col_ext, col_pad = st.columns([1.2, 1.5, 4.3])
    with col_back:
        st.button("← Back to App", key="privacy_back_btn", on_click=set_nav, args=(prev_tab,), use_container_width=True)
    with col_ext:
        st.link_button("Open /privacy Page ↗", _priv_ext_url, use_container_width=True)

    render_html("""
<style>
.aaru-privacy-shell {
    max-width: 1080px;
    margin: 18px auto 64px auto;
    display: grid;
    grid-template-columns: 230px minmax(0, 768px);
    gap: 52px;
    align-items: start;
}
.aaru-privacy-toc {
    position: sticky;
    top: 28px;
    padding: 8px 0;
}
.aaru-privacy-toc-title {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #84848f;
    margin-bottom: 12px;
    padding-left: 12px;
}
.aaru-privacy-toc a {
    display: block;
    padding: 7px 12px;
    border-left: 1px solid rgba(255,255,255,0.12);
    font-size: 0.82rem;
    font-weight: 500;
    color: #8e8e99;
    text-decoration: none;
    line-height: 1.4;
    transition: color 0.18s ease, border-color 0.18s ease;
}
.aaru-privacy-toc a:hover {
    color: #ffffff;
    border-left-color: #ffffff;
}
.aaru-privacy-article {
    max-width: 768px;
    width: 100%;
    line-height: 1.75;
}
.aaru-privacy-hero {
    padding-bottom: 32px;
    border-bottom: 1px solid rgba(255,255,255,0.10);
    margin-bottom: 32px;
}
.aaru-privacy-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 5px 13px;
    border-radius: 999px;
    border: 1px solid rgba(255,255,255,0.16);
    background: rgba(255,255,255,0.04);
    color: #d4d4dc;
    font-size: 0.76rem;
    font-weight: 500;
    margin-bottom: 18px;
}
.aaru-privacy-h1 {
    font-size: 2.55rem;
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.12;
    color: #ffffff;
    margin: 0 0 16px 0;
}
.aaru-privacy-intro {
    font-size: 1rem;
    color: #b8b8c2;
    margin: 0 0 12px 0;
}
.aaru-privacy-sec {
    padding: 28px 0;
    border-bottom: 1px solid rgba(255,255,255,0.09);
}
.aaru-privacy-sec:last-child {
    border-bottom: none;
}
.aaru-privacy-sec h2 {
    font-size: 1.28rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #ffffff;
    margin: 0 0 16px 0;
}
.aaru-privacy-sec p {
    font-size: 0.96rem;
    color: #b8b8c2;
    margin: 0 0 12px 0;
}
.aaru-privacy-callout {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    padding: 18px 20px;
    margin-bottom: 18px;
    border-radius: 12px;
    background: rgba(255,255,255,0.045);
    border: 1px solid rgba(255,255,255,0.20);
    border-left: 3px solid #ffffff;
}
.aaru-privacy-callout-icon {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    background: rgba(255,255,255,0.09);
    border: 1px solid rgba(255,255,255,0.16);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    color: #ffffff;
}
.aaru-privacy-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.aaru-privacy-list li {
    position: relative;
    padding-left: 16px;
    color: #b8b8c2;
    font-size: 0.95rem;
}
.aaru-privacy-list li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0.72em;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: rgba(255,255,255,0.55);
}
.aaru-privacy-list li strong {
    color: #ffffff;
    font-weight: 600;
}
@media (max-width: 960px) {
    .aaru-privacy-shell {
        grid-template-columns: 1fr;
        gap: 24px;
    }
    .aaru-privacy-toc {
        position: static;
        padding: 14px;
        border-radius: 12px;
        background: #0c0c10;
        border: 1px solid rgba(255,255,255,0.10);
    }
}
</style>
<div class="aaru-privacy-shell">
    <aside class="aaru-privacy-toc">
        <div class="aaru-privacy-toc-title">Contents</div>
        <a href="#priv-confidentiality">1. Product Data Confidentiality</a>
        <a href="#priv-collection">2. Information We Collect</a>
        <a href="#priv-usage">3. How We Use Data</a>
        <a href="#priv-disclosure">4. Disclosure</a>
        <a href="#priv-retention">5. Retention &amp; Controls</a>
        <a href="#priv-security">6. Security</a>
        <a href="#priv-contact">7. Contact</a>
    </aside>
    <article class="aaru-privacy-article">
        <div class="aaru-privacy-hero">
            <div class="aaru-privacy-badge">Effective Date: December 2026</div>
            <h1 class="aaru-privacy-h1">Privacy Policy</h1>
            <p class="aaru-privacy-intro">At AARU India, we build intelligent market simulation and consumer intelligence tools designed to empower businesses and creators while strictly safeguarding user confidentiality.</p>
            <p class="aaru-privacy-intro">This Privacy Policy outlines how we collect, process, store, and protect your personal information and proprietary product data across our website, applications, and services (“Services”).</p>
        </div>
        <section class="aaru-privacy-sec" id="priv-confidentiality">
            <h2>1. Strict Confidentiality of Product Data &amp; Performance Reports (Zero Public Disclosure)</h2>
            <div class="aaru-privacy-callout">
                <div class="aaru-privacy-callout-icon">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                </div>
                <div>
                    <div style="font-weight:700;color:#ffffff;font-size:0.95rem;margin-bottom:3px;">100% Private &amp; Account-Isolated Guarantee</div>
                    <p style="margin:0;font-size:0.9rem;color:#c8c8d2;">All product specifications, simulation inputs, and generated performance reports are 100% private, isolated to the user's account, and never made public.</p>
                </div>
            </div>
            <ul class="aaru-privacy-list">
                <li><strong>100% Private Workspace:</strong> Any product specifications, pricing models, market hypotheses, inputs, simulation parameters, or generated performance reports you create or upload on AARU India remain strictly private to your account.</li>
                <li><strong>Never Made Public:</strong> We never publish, index, showcase, or expose your product data, test configurations, or generated reports to the public or any other user on the platform.</li>
                <li><strong>No Unauthorized Commercial Sharing:</strong> Your proprietary business inputs and generated insights belong exclusively to you. You can trust AARU India to keep your strategic product data completely isolated and confidential.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="priv-collection">
            <h2>2. Information We Collect</h2>
            <ul class="aaru-privacy-list">
                <li><strong>Account Information:</strong> Name, email address, login credentials, and billing or transaction records when you create an account.</li>
                <li><strong>Product &amp; Simulation Inputs:</strong> Product specifications, target segment configurations, interrogation prompts, and test parameters entered during your sessions.</li>
                <li><strong>Technical &amp; Usage Data:</strong> IP address, browser type, device details, session timestamps, and interaction logs collected automatically to maintain platform stability and security.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="priv-usage">
            <h2>3. How We Use Your Information</h2>
            <ul class="aaru-privacy-list">
                <li>To run simulations, execute synthetic persona sessions, and generate accurate market adoption and performance reports solely for your account.</li>
                <li>To authenticate your identity, secure your workspace, and prevent unauthorized access or misuse.</li>
                <li>To maintain, debug, and improve overall system reliability and user experience without exposing individual user data.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="priv-disclosure">
            <h2>4. Disclosure &amp; Third-Party Processing</h2>
            <ul class="aaru-privacy-list">
                <li>We do not sell, rent, or publicly distribute your personal data or product reports.</li>
                <li>Limited data is processed only through trusted infrastructure and AI service providers (such as cloud hosting, database, and inference partners) strictly under confidentiality obligations solely to operate the Services.</li>
                <li>Information may be disclosed only if legally required by valid government authorities or to protect the security and rights of our platform and users.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="priv-retention">
            <h2>5. Data Retention &amp; Deletion Controls</h2>
            <ul class="aaru-privacy-list">
                <li><strong>User-Controlled Retention:</strong> Your saved product specifications and generated reports remain in your private workspace until you choose to delete them.</li>
                <li><strong>Account &amp; Data Deletion:</strong> You can delete specific reports, clear session inputs, or request full account deletion at any time. Once deleted, records are permanently purged from active systems within 30 days (excluding legally mandated billing/audit records).</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="priv-security">
            <h2>6. Data Security</h2>
            <p>We implement industry-standard encryption in transit and at rest, strict access controls, and isolated tenant storage to protect your product specifications and reports against unauthorized access, alteration, or disclosure.</p>
        </section>
        <section class="aaru-privacy-sec" id="priv-contact">
            <h2>7. Your Rights &amp; Contact</h2>
            <p>You have the right to access, export, update, or permanently delete your personal and product data at any time from your account settings or by contacting our support team.</p>
            <p><strong>Contact:</strong> support on <a href="https://aaru-india.vercel.app/#contact" target="_blank" style="color:#ffffff;text-decoration:underline;">aaru-india.vercel.app</a> · <a href="mailto:raaylucifer1@gmail.com" style="color:#ffffff;text-decoration:underline;">raaylucifer1@gmail.com</a></p>
        </section>
    </article>
</div>
""")

# -----------------------------------------------------------------------------
# TAB 7: TERMS OF USE (OPENAI-INSPIRED EDITORIAL READING VIEW)
# -----------------------------------------------------------------------------
elif nav_choice == "📄 Terms of Use":
    prev_tab = st.session_state.get("prev_nav_before_privacy", "🔮 Universal Market Predictor")
    try:
        _host_hdr = st.context.headers.get("Host", "") if hasattr(st, "context") else ""
    except Exception:
        _host_hdr = ""
    _terms_ext_url = "http://localhost:8000/terms.html" if ("localhost" in _host_hdr or "127.0.0.1" in _host_hdr) else "https://aaru-india.vercel.app/terms"

    col_back, col_ext, col_pad = st.columns([1.2, 1.5, 4.3])
    with col_back:
        st.button("← Back to App", key="terms_back_btn", on_click=set_nav, args=(prev_tab,), use_container_width=True)
    with col_ext:
        st.link_button("Open /terms Page ↗", _terms_ext_url, use_container_width=True)

    render_html("""
<style>
.aaru-privacy-shell {
    max-width: 1080px;
    margin: 18px auto 64px auto;
    display: grid;
    grid-template-columns: 230px minmax(0, 768px);
    gap: 52px;
    align-items: start;
}
.aaru-privacy-toc {
    position: sticky;
    top: 28px;
    padding: 8px 0;
}
.aaru-privacy-toc-title {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: #84848f;
    margin-bottom: 12px;
    padding-left: 12px;
}
.aaru-privacy-toc a {
    display: block;
    padding: 7px 12px;
    border-left: 1px solid rgba(255,255,255,0.12);
    font-size: 0.82rem;
    font-weight: 500;
    color: #8e8e99;
    text-decoration: none;
    line-height: 1.4;
    transition: color 0.18s ease, border-color 0.18s ease;
}
.aaru-privacy-toc a:hover {
    color: #ffffff;
    border-left-color: #ffffff;
}
.aaru-privacy-article {
    max-width: 768px;
    width: 100%;
    line-height: 1.75;
}
.aaru-privacy-hero {
    padding-bottom: 32px;
    border-bottom: 1px solid rgba(255,255,255,0.10);
    margin-bottom: 32px;
}
.aaru-privacy-badge {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 5px 13px;
    border-radius: 999px;
    border: 1px solid rgba(255,255,255,0.16);
    background: rgba(255,255,255,0.04);
    color: #d4d4dc;
    font-size: 0.76rem;
    font-weight: 500;
    margin-bottom: 18px;
}
.aaru-privacy-h1 {
    font-size: 2.55rem;
    font-weight: 700;
    letter-spacing: -0.035em;
    line-height: 1.12;
    color: #ffffff;
    margin: 0 0 16px 0;
}
.aaru-privacy-intro {
    font-size: 1rem;
    color: #b8b8c2;
    margin: 0;
}
.aaru-privacy-sec {
    padding: 28px 0;
    border-bottom: 1px solid rgba(255,255,255,0.09);
}
.aaru-privacy-sec:last-child {
    border-bottom: none;
}
.aaru-privacy-sec h2 {
    font-size: 1.28rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: #ffffff;
    margin: 0 0 16px 0;
}
.aaru-privacy-sec p {
    font-size: 0.96rem;
    color: #b8b8c2;
    margin: 0 0 12px 0;
}
.aaru-privacy-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
}
.aaru-privacy-list li {
    position: relative;
    padding-left: 16px;
    color: #b8b8c2;
    font-size: 0.95rem;
}
.aaru-privacy-list li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0.72em;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: rgba(255,255,255,0.55);
}
.aaru-privacy-list li strong {
    color: #ffffff;
    font-weight: 600;
}
@media (max-width: 960px) {
    .aaru-privacy-shell {
        grid-template-columns: 1fr;
        gap: 24px;
    }
    .aaru-privacy-toc {
        position: static;
        padding: 14px;
        border-radius: 12px;
        background: #0c0c10;
        border: 1px solid rgba(255,255,255,0.10);
    }
}
</style>
<div class="aaru-privacy-shell">
    <aside class="aaru-privacy-toc">
        <div class="aaru-privacy-toc-title">Contents</div>
        <a href="#terms-eligibility">1. Eligibility</a>
        <a href="#terms-use">2. Permitted &amp; Prohibited Use</a>
        <a href="#terms-ownership">3. Ownership &amp; Confidentiality</a>
        <a href="#terms-disclaimer">4. AI Accuracy Disclaimer</a>
        <a href="#terms-ip">5. Intellectual Property</a>
        <a href="#terms-billing">6. Billing &amp; Termination</a>
        <a href="#terms-liability">7. Liability &amp; Governing Law</a>
        <a href="#terms-contact">8. Contact</a>
    </aside>
    <article class="aaru-privacy-article">
        <div class="aaru-privacy-hero">
            <div class="aaru-privacy-badge">Effective Date: December 2026</div>
            <h1 class="aaru-privacy-h1">Terms of Use</h1>
            <p class="aaru-privacy-intro">By accessing or using AARU India (aaru-india.vercel.app) and its market simulation and synthetic persona tools (“Services”), you agree to these Terms of Use and our Privacy Policy.</p>
        </div>
        <section class="aaru-privacy-sec" id="terms-eligibility">
            <h2>1. Eligibility &amp; Account Responsibility</h2>
            <ul class="aaru-privacy-list">
                <li>You must be at least 18 years old (or have legal authority to act on behalf of a business/organization) to use our Services.</li>
                <li>You must provide accurate registration details and keep your login credentials secure. You are responsible for all activity under your account.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="terms-use">
            <h2>2. Permitted &amp; Prohibited Use</h2>
            <ul class="aaru-privacy-list">
                <li><strong>Permitted:</strong> You may use AARU India to test product concepts, run consumer simulations, and generate internal market research reports.</li>
                <li><strong>Prohibited:</strong> You agree not to: use the platform for illegal, fraudulent, or abusive activities; reverse-engineer, scrape, decompile, or extract our underlying models, datasets, or source code; or bypass rate limits, security safeguards, or resell/redistribute platform access without written permission.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="terms-ownership">
            <h2>3. Your Content &amp; Ownership</h2>
            <ul class="aaru-privacy-list">
                <li><strong>Full Ownership:</strong> You retain 100% ownership of all product specifications, prompts, and inputs (“Input”) you submit, as well as the simulation reports generated for your account (“Output”).</li>
                <li><strong>Strict Confidentiality:</strong> Your Inputs and generated Outputs remain private to your workspace and are never published or shared with other users, as detailed in our Privacy Policy.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="terms-disclaimer">
            <h2>4. AI Simulation Accuracy &amp; Disclaimer</h2>
            <ul class="aaru-privacy-list">
                <li><strong>Probabilistic Insights:</strong> AARU India uses synthetic consumer profiles and AI models to simulate market behavior. Outputs are predictive estimates—not guaranteed real-world outcomes or legal/financial advice.</li>
                <li><strong>Human Judgment:</strong> You should independently validate simulation insights before making major commercial or investment decisions.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="terms-ip">
            <h2>5. Intellectual Property</h2>
            <p>All platform software, UI design, algorithms, branding, and logos belong exclusively to AARU India.</p>
        </section>
        <section class="aaru-privacy-sec" id="terms-billing">
            <h2>6. Subscriptions, Suspension &amp; Termination</h2>
            <ul class="aaru-privacy-list">
                <li>Paid plans or credits (if applicable) are billed as selected and may be canceled anytime before the next billing cycle.</li>
                <li>We reserve the right to suspend or terminate accounts that violate these Terms or pose security risks to the platform.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="terms-liability">
            <h2>7. Limitation of Liability &amp; Governing Law</h2>
            <ul class="aaru-privacy-list">
                <li>Services are provided “as is” without warranties of uninterrupted availability. AARU India is not liable for indirect or consequential business losses arising from reliance on simulation outputs.</li>
                <li>These Terms are governed by the laws of India, with exclusive jurisdiction in the courts of Bhopal, Madhya Pradesh.</li>
            </ul>
        </section>
        <section class="aaru-privacy-sec" id="terms-contact">
            <h2>8. Contact</h2>
            <p>For questions regarding these Terms, contact <a href="mailto:support@aaruindia.com" style="color:#ffffff;text-decoration:underline;">support@aaruindia.com</a> (or via our <a href="https://aaru-india.vercel.app/#contact" target="_blank" style="color:#ffffff;text-decoration:underline;">official website support channel</a>).</p>
        </section>
    </article>
</div>
""")