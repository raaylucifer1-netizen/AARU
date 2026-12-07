"""
AARU India — Dual-Stage AI Market Predictor Framework.
Stage 1: Quantitative Market Predictor (AARU Dense Multiversal Cognitive Two-Tower Neural Network).
Stage 2: Qualitative Persona Review Agent (Live Google Gemini 3.5 Enterprise & Generative Indian Consumer Voices).
"""

from .persona_retriever import PersonaRetriever
from .stage1_predictor import Stage1Predictor
from .two_tower_net import AaruTwoTowerNet
from .consumer_economics import ConsumerEconomicsEngine
from .web_intelligence import WebMarketIntelligence
from .semantic_analyzer import ProductSemanticAnalyzer
from .qualitative_agent import QualitativePersonaAgent
from .focus_group import FocusGroupSimulator
from .evaluator import DualStageEvaluator
from .simulator import UniversalMarketSimulator, SUPPORTED_CATEGORIES
from .taxonomy import UniversalProductTaxonomy, UNIVERSAL_TAXONOMY
from .feature_mapping import ModelFeatureMappingEngine

__all__ = [
    "PersonaRetriever",
    "Stage1Predictor",
    "AaruTwoTowerNet",
    "ConsumerEconomicsEngine",
    "WebMarketIntelligence",
    "ProductSemanticAnalyzer",
    "QualitativePersonaAgent",
    "FocusGroupSimulator",
    "DualStageEvaluator",
    "UniversalMarketSimulator",
    "SUPPORTED_CATEGORIES",
    "UniversalProductTaxonomy",
    "UNIVERSAL_TAXONOMY",
    "ModelFeatureMappingEngine"
]
