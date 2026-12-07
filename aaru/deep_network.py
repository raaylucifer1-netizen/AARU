import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import Dict, Any, Tuple

class AaruDeepMarketNet(nn.Module):
    """
    AARU Deep Neural Network for Indian Consumer Market Simulation.
    Learns non-linear interactions between Persona Demographics/Economics/Psychographics
    and Product Price/Category/Attributes.

    Zero hardcoded piecewise heuristics: all ratings, purchase intents, price perceptions,
    and NPS scores are computed via learned neural tensor weights.
    """
    def __init__(
        self,
        num_cities: int = 100,
        num_states: int = 40,
        num_occupations: int = 30,
        num_tech_adoptions: int = 10,
        num_educations: int = 15,
        num_categories: int = 50,
        num_numeric_features: int = 24,
        embed_dim: int = 16,
        hidden_dims: Tuple[int, ...] = (512, 256, 128, 64)
    ):
        super().__init__()
        
        # Categorical Entity Embeddings
        self.city_embed = nn.Embedding(num_cities, embed_dim)
        self.state_embed = nn.Embedding(num_states, embed_dim // 2)
        self.occ_embed = nn.Embedding(num_occupations, embed_dim)
        self.tech_embed = nn.Embedding(num_tech_adoptions, embed_dim // 2)
        self.edu_embed = nn.Embedding(num_educations, embed_dim // 2)
        self.cat_embed = nn.Embedding(num_categories, embed_dim)
        
        total_embed_dim = embed_dim * 3 + (embed_dim // 2) * 3
        total_input_dim = total_embed_dim + num_numeric_features
        
        # Deep Feature Fusion Trunk
        layers = []
        prev_dim = total_input_dim
        for i, h_dim in enumerate(hidden_dims):
            layers.append(nn.Linear(prev_dim, h_dim))
            layers.append(nn.LayerNorm(h_dim))
            layers.append(nn.GELU())
            if i < len(hidden_dims) - 1:
                layers.append(nn.Dropout(0.15))
            prev_dim = h_dim
            
        self.backbone = nn.Sequential(*layers)
        
        # Multi-Task Prediction Heads
        # Head 1: Star Rating (1.0 to 5.0)
        self.rating_head = nn.Sequential(
            nn.Linear(prev_dim, 32),
            nn.GELU(),
            nn.Linear(32, 1),
            nn.Sigmoid()  # Scaled to [1.0, 5.0]
        )
        
        # Head 2: Purchase Intent Percentage (0.0 to 100.0)
        self.intent_head = nn.Sequential(
            nn.Linear(prev_dim, 32),
            nn.GELU(),
            nn.Linear(32, 1),
            nn.Sigmoid()  # Scaled to [0.0, 100.0]
        )
        
        # Head 3: Price Perception (3 classes: Great Value, Fair, Too Expensive)
        self.perception_head = nn.Sequential(
            nn.Linear(prev_dim, 32),
            nn.GELU(),
            nn.Linear(32, 3)
        )
        
        # Head 4: NPS Score (0.0 to 10.0)
        self.nps_head = nn.Sequential(
            nn.Linear(prev_dim, 32),
            nn.GELU(),
            nn.Linear(32, 1),
            nn.Sigmoid()  # Scaled to [0.0, 10.0]
        )

    def forward(
        self,
        cat_indices: torch.Tensor,   # Shape: [B, 6] (city, state, occ, tech, edu, cat)
        num_features: torch.Tensor   # Shape: [B, num_numeric_features]
    ) -> Dict[str, torch.Tensor]:
        # Extract embeddings
        e_city = self.city_embed(cat_indices[:, 0])
        e_state = self.state_embed(cat_indices[:, 1])
        e_occ = self.occ_embed(cat_indices[:, 2])
        e_tech = self.tech_embed(cat_indices[:, 3])
        e_edu = self.edu_embed(cat_indices[:, 4])
        e_cat = self.cat_embed(cat_indices[:, 5])
        
        embeddings_concat = torch.cat([e_city, e_state, e_occ, e_tech, e_edu, e_cat], dim=-1)
        x = torch.cat([embeddings_concat, num_features], dim=-1)
        
        latent = self.backbone(x)
        
        # Scaled continuous heads
        rating = 1.0 + 4.0 * self.rating_head(latent).squeeze(-1)
        intent = 100.0 * self.intent_head(latent).squeeze(-1)
        perception_logits = self.perception_head(latent)
        nps = 10.0 * self.nps_head(latent).squeeze(-1)
        
        return {
            "rating": rating,
            "purchase_intent": intent,
            "perception_logits": perception_logits,
            "nps": nps
        }
