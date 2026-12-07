import zlib
import torch
import torch.nn as nn
import torch.nn.functional as F
from typing import Dict, Any, Tuple, Optional

class ProductTextSemanticEncoder(nn.Module):
    """
    Multiversal Semantic Feature Projector for freeform product text.
    Encodes product descriptions, claims, ingredients, and specs into dense 64-dimensional semantic vectors.
    """
    def __init__(self, vocab_size: int = 1000, out_dim: int = 64):
        super().__init__()
        self.vocab_size = vocab_size
        self.proj = nn.Sequential(
            nn.Linear(vocab_size, 128),
            nn.LayerNorm(128),
            nn.GELU(),
            nn.Linear(128, out_dim),
            nn.LayerNorm(out_dim)
        )

    def text_to_bow(self, text: str) -> torch.Tensor:
        """Deterministic word-hash bag-of-words vector (stable across process restarts via CRC32)."""
        vec = torch.zeros(self.vocab_size, dtype=torch.float32)
        words = str(text or "").lower().replace(",", " ").replace(".", " ").replace(":", " ").split()
        for w in words:
            if len(w) > 2:
                idx = zlib.crc32(w.encode("utf-8")) % self.vocab_size
                vec[idx] += 1.0
        norm = torch.norm(vec)
        if norm > 0:
            vec = vec / norm
        return vec

    def forward(self, bow_batch: torch.Tensor) -> torch.Tensor:
        clean = torch.nan_to_num(bow_batch.to(dtype=torch.float32), nan=0.0, posinf=1.0, neginf=0.0)
        return self.proj(clean)


class UserTower(nn.Module):
    """
    Cognitive User Tower:
    Encodes 50+ demographic, financial, and psychographic features into:
    1. Global user vector Vu (128-d)
    2. Six psychological trait facets (Financial, Hedonic/Sensory, Cultural, Utilitarian, Innovation/Risk, Competition)
       each in 64-d space for Multiversal Cross-Attention Deliberation.
    """
    def __init__(
        self,
        num_cities: int = 100,
        num_states: int = 40,
        num_occupations: int = 30,
        num_tech_adoptions: int = 10,
        num_educations: int = 15,
        num_numeric_features: int = 20,
        embed_dim: int = 32,
        latent_dim: int = 128
    ):
        super().__init__()
        self.city_embed = nn.Embedding(num_cities, embed_dim)
        self.state_embed = nn.Embedding(num_states, embed_dim // 2)
        self.occ_embed = nn.Embedding(num_occupations, embed_dim)
        self.tech_embed = nn.Embedding(num_tech_adoptions, embed_dim // 2)
        self.edu_embed = nn.Embedding(num_educations, embed_dim // 2)
        
        cat_dim = embed_dim * 2 + (embed_dim // 2) * 3
        total_in = cat_dim + num_numeric_features
        
        # Dense Residual Representation Backbone
        self.layer1 = nn.Sequential(
            nn.Linear(total_in, 512),
            nn.LayerNorm(512),
            nn.GELU(),
            nn.Dropout(0.05)
        )
        self.layer2 = nn.Sequential(
            nn.Linear(512, 256),
            nn.LayerNorm(256),
            nn.GELU(),
            nn.Dropout(0.05)
        )
        self.layer3 = nn.Sequential(
            nn.Linear(256, 128),
            nn.LayerNorm(128),
            nn.GELU()
        )
        self.skip = nn.Linear(total_in, 128)
        self.post_norm = nn.LayerNorm(128)
        
        self.vu_proj = nn.Linear(128, latent_dim)
        
        # 6 Psychological Multiversal Facet Projectors for Cross-Attention Thinking
        # Facet 1: Financial Liquidity & Debt Aversion
        self.facet_finance = nn.Linear(128, 64)
        # Facet 2: Hedonic Desire, Status & Sensory Affinity
        self.facet_hedonic = nn.Linear(128, 64)
        # Facet 3: Cultural & Regional Conditioning
        self.facet_culture = nn.Linear(128, 64)
        # Facet 4: Practical Everyday Utility & Routine Alignment
        self.facet_utility = nn.Linear(128, 64)
        # Facet 5: Innovation, Tech Adoption & Risk Appetite
        self.facet_risk = nn.Linear(128, 64)
        # Facet 6: Brand Loyalty & Competitor Resistance Moat
        self.facet_competition = nn.Linear(128, 64)

    def forward(self, cat_indices: torch.Tensor, num_features: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        cat_indices = cat_indices.to(dtype=torch.long)
        c = self.city_embed(torch.clamp(cat_indices[:, 0], 0, self.city_embed.num_embeddings - 1))
        s = self.state_embed(torch.clamp(cat_indices[:, 1], 0, self.state_embed.num_embeddings - 1))
        o = self.occ_embed(torch.clamp(cat_indices[:, 2], 0, self.occ_embed.num_embeddings - 1))
        t = self.tech_embed(torch.clamp(cat_indices[:, 3], 0, self.tech_embed.num_embeddings - 1))
        e = self.edu_embed(torch.clamp(cat_indices[:, 4], 0, self.edu_embed.num_embeddings - 1))

        num_clean = torch.clamp(
            torch.nan_to_num(num_features.to(dtype=torch.float32), nan=0.0, posinf=5.0, neginf=-5.0),
            -10.0,
            10.0,
        )
        x = torch.cat([c, s, o, t, e, num_clean], dim=-1)
        
        h = self.layer1(x)
        h = self.layer2(h)
        h = self.layer3(h)
        feat = self.post_norm(h + self.skip(x))
        
        vu = F.normalize(self.vu_proj(feat), p=2, dim=-1)
        
        f1 = self.facet_finance(feat).unsqueeze(1)      # [B, 1, 64]
        f2 = self.facet_hedonic(feat).unsqueeze(1)      # [B, 1, 64]
        f3 = self.facet_culture(feat).unsqueeze(1)      # [B, 1, 64]
        f4 = self.facet_utility(feat).unsqueeze(1)      # [B, 1, 64]
        f5 = self.facet_risk(feat).unsqueeze(1)         # [B, 1, 64]
        f6 = self.facet_competition(feat).unsqueeze(1)  # [B, 1, 64]
        
        trait_facets = torch.cat([f1, f2, f3, f4, f5, f6], dim=1) # [B, 6, 64]
        return vu, trait_facets


class ProductTower(nn.Module):
    """
    Cognitive Product Tower:
    Encodes product category, text semantics, unit price, form factor, and benchmark positioning.
    Outputs global Vp (128-d) and Two Product Query Heads Qp (2 x 64-d) for Cross-Attention.
    """
    def __init__(
        self,
        num_categories: int = 60,
        cat_embed_dim: int = 32,
        text_dim: int = 64,
        num_product_features: int = 8,
        latent_dim: int = 128
    ):
        super().__init__()
        self.cat_embed = nn.Embedding(num_categories, cat_embed_dim)
        total_in = cat_embed_dim + text_dim + num_product_features
        
        self.mlp = nn.Sequential(
            nn.Linear(total_in, 256),
            nn.LayerNorm(256),
            nn.GELU(),
            nn.Dropout(0.05),
            nn.Linear(256, 128),
            nn.LayerNorm(128),
            nn.GELU()
        )
        self.skip = nn.Linear(total_in, 128)
        self.post_norm = nn.LayerNorm(128)
        
        self.vp_proj = nn.Linear(128, latent_dim)
        # 2 Query Heads: Functional/Economic Query & Hedonic/Experiential Query
        self.qp_proj = nn.Linear(128, 128)

    def forward(
        self,
        category_idx: torch.Tensor,
        text_embeddings: torch.Tensor,
        product_features: torch.Tensor
    ) -> Tuple[torch.Tensor, torch.Tensor]:
        c_idx = torch.clamp(category_idx.to(dtype=torch.long), 0, self.cat_embed.num_embeddings - 1)
        c = self.cat_embed(c_idx)
        text_clean = torch.nan_to_num(text_embeddings.to(dtype=torch.float32), nan=0.0, posinf=5.0, neginf=-5.0)
        prod_clean = torch.clamp(
            torch.nan_to_num(product_features.to(dtype=torch.float32), nan=0.0, posinf=5.0, neginf=-5.0),
            -10.0,
            10.0,
        )
        x = torch.cat([c, text_clean, prod_clean], dim=-1)
        feat = self.post_norm(self.mlp(x) + self.skip(x))
        
        vp = F.normalize(self.vp_proj(feat), p=2, dim=-1)
        qp = self.qp_proj(feat).view(-1, 2, 64) # [B, 2, 64]
        return vp, qp


class MultiversalCrossAttention(nn.Module):
    """
    Multi-Head Cross-Attention Deliberation Layer ("Cognitive Deliberation Engine").
    Allows 2 Product Queries (Functional & Hedonic) to attend dynamically over the Persona's
    6 Psychological Facets (Financial, Sensory, Cultural, Utility, Risk, Competition).
    """
    def __init__(self, dim: int = 64):
        super().__init__()
        self.scale = 1.0 / (dim ** 0.5)

    def forward(self, qp: torch.Tensor, trait_facets: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        # qp: [B, 2, 64], trait_facets: [B, 6, 64]
        scores = torch.bmm(qp, trait_facets.transpose(1, 2)) * self.scale # [B, 2, 6]
        attn_weights = F.softmax(scores, dim=-1) # [B, 2, 6]
        attended = torch.bmm(attn_weights, trait_facets) # [B, 2, 64]
        attended_flat = attended.view(-1, 128) # [B, 128]
        # Mean attention weights across heads for visualization [B, 6]
        mean_weights = torch.mean(attn_weights, dim=1)
        return attended_flat, mean_weights


class MixtureOfExpertsTrunk(nn.Module):
    """
    Mixture-of-Experts (MoE) Multiversal Decision Trunk:
    Routes consumer-product interactions to 6 specialized deep expert networks:
    1. Affordability & Cash/UPI Strain Expert
    2. Financed & Credit Gating Expert
    3. Sensory, Status & Hedonic Value Expert
    4. Cultural & Regional Adoption Expert
    5. Utilitarian & Functional Durability Expert
    6. Competitive Moat & Substitute Resistance Expert
    """
    def __init__(self, in_dim: int, expert_hidden: int = 128, out_dim: int = 128):
        super().__init__()
        # Softmax Gating Router
        self.router = nn.Sequential(
            nn.Linear(in_dim, 128),
            nn.LayerNorm(128),
            nn.GELU(),
            nn.Linear(128, 6),
            nn.Softmax(dim=-1)
        )
        
        # 6 Specialized Deep MLPs with Residual Skips
        self.expert_affordability = self._build_expert(in_dim, expert_hidden, out_dim)
        self.expert_credit = self._build_expert(in_dim, expert_hidden, out_dim)
        self.expert_hedonic = self._build_expert(in_dim, expert_hidden, out_dim)
        self.expert_cultural = self._build_expert(in_dim, expert_hidden, out_dim)
        self.expert_utilitarian = self._build_expert(in_dim, expert_hidden, out_dim)
        self.expert_competition = self._build_expert(in_dim, expert_hidden, out_dim)

    def _build_expert(self, in_d: int, hid_d: int, out_d: int) -> nn.Sequential:
        return nn.Sequential(
            nn.Linear(in_d, hid_d),
            nn.LayerNorm(hid_d),
            nn.GELU(),
            nn.Linear(hid_d, hid_d),
            nn.LayerNorm(hid_d),
            nn.GELU(),
            nn.Linear(hid_d, out_d)
        )

    def forward(self, x: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        # Gating weights: [B, 6]
        gating = self.router(x)
        
        e1 = self.expert_affordability(x)
        e2 = self.expert_credit(x)
        e3 = self.expert_hedonic(x)
        e4 = self.expert_cultural(x)
        e5 = self.expert_utilitarian(x)
        e6 = self.expert_competition(x)
        
        experts_stacked = torch.stack([e1, e2, e3, e4, e5, e6], dim=1) # [B, 6, out_d]
        fused = torch.sum(gating.unsqueeze(-1) * experts_stacked, dim=1) # [B, out_d]
        return fused, gating


class AaruTwoTowerNet(nn.Module):
    """
    Cognitive Two-Tower Dense Multiversal Neural Network with Cross-Attention Thinking & Mixture-of-Experts (MoE).
    Designed to scale to 2+ billion persona evaluations with sub-second inference.
    """
    def __init__(
        self,
        num_cities: int = 100,
        num_states: int = 40,
        num_occupations: int = 30,
        num_tech_adoptions: int = 10,
        num_educations: int = 15,
        num_categories: int = 60,
        num_user_numeric: int = 20,
        num_prod_numeric: int = 8,
        latent_dim: int = 128
    ):
        super().__init__()
        self.user_tower = UserTower(
            num_cities=num_cities,
            num_states=num_states,
            num_occupations=num_occupations,
            num_tech_adoptions=num_tech_adoptions,
            num_educations=num_educations,
            num_numeric_features=num_user_numeric,
            latent_dim=latent_dim
        )
        self.product_tower = ProductTower(
            num_categories=num_categories,
            cat_embed_dim=32,
            text_dim=64,
            num_product_features=num_prod_numeric,
            latent_dim=latent_dim
        )
        self.text_encoder = ProductTextSemanticEncoder(vocab_size=1000, out_dim=64)
        
        # Thinking Layer (2-head attention over 6 facets)
        self.cognitive_attention = MultiversalCrossAttention(dim=64)
        
        # MoE Fusion Inputs:
        # Vu (128) + Vp (128) + Vu * Vp (128) + DotSim (1) + Attended Thought (128) + Strains (4) = 517
        fusion_dim = latent_dim * 3 + 1 + 128 + 4
        self.moe_trunk = MixtureOfExpertsTrunk(in_dim=fusion_dim, expert_hidden=128, out_dim=128)
        
        # Multi-Task Prediction Heads
        self.cash_intent_head = nn.Sequential(
            nn.Linear(128, 64),
            nn.GELU(),
            nn.Linear(64, 1),
            nn.Sigmoid()
        )
        
        self.emi_intent_head = nn.Sequential(
            nn.Linear(128, 64),
            nn.GELU(),
            nn.Linear(64, 1),
            nn.Sigmoid()
        )
        
        self.rating_head = nn.Sequential(
            nn.Linear(128, 64),
            nn.GELU(),
            nn.Linear(64, 1),
            nn.Sigmoid()
        )
        
        self.perception_head = nn.Sequential(
            nn.Linear(128, 64),
            nn.GELU(),
            nn.Linear(64, 3)
        )
        
        self.nps_head = nn.Sequential(
            nn.Linear(128, 64),
            nn.GELU(),
            nn.Linear(64, 1),
            nn.Sigmoid()
        )

        self.retention_head = nn.Sequential(
            nn.Linear(128, 64),
            nn.GELU(),
            nn.Linear(64, 1),
            nn.Sigmoid()
        )

    def forward(
        self,
        u_cat: torch.Tensor,
        u_num: torch.Tensor,
        p_cat: torch.Tensor,
        p_bow: torch.Tensor,
        p_num: torch.Tensor,
        strain_tensors: torch.Tensor
    ) -> Dict[str, torch.Tensor]:
        vu, trait_facets = self.user_tower(u_cat, u_num)
        text_emb = self.text_encoder(p_bow)
        vp, qp = self.product_tower(p_cat, text_emb, p_num)

        # 1. Cognitive Multiversal Deliberation (Cross-Attention)
        attended_thought, attn_weights = self.cognitive_attention(qp, trait_facets)

        # 2. Bilinear dot & element-wise interaction
        dot_sim = torch.sum(vu * vp, dim=-1, keepdim=True)
        elem_prod = vu * vp

        # 3. Dense Cross-Tower MoE Fusion
        strain_clean = torch.clamp(
            torch.nan_to_num(strain_tensors.to(dtype=torch.float32), nan=0.0, posinf=5.0, neginf=-5.0),
            -10.0,
            10.0,
        )
        fusion = torch.cat([vu, vp, elem_prod, dot_sim, attended_thought, strain_clean], dim=-1)
        latent, moe_weights = self.moe_trunk(fusion)
        
        # 4. Multi-Task Predictions
        cash_intent = 100.0 * self.cash_intent_head(latent).squeeze(-1)
        emi_intent = 100.0 * self.emi_intent_head(latent).squeeze(-1)
        rating = 1.0 + 4.0 * self.rating_head(latent).squeeze(-1)
        perception_logits = self.perception_head(latent)
        nps = 10.0 * self.nps_head(latent).squeeze(-1)
        retention = 100.0 * self.retention_head(latent).squeeze(-1)
        
        return {
            "vu": vu,
            "vp": vp,
            "affinity_score": dot_sim.squeeze(-1),
            "cash_purchase_intent": cash_intent,
            "financed_purchase_intent": emi_intent,
            "predicted_rating": rating,
            "perception_logits": perception_logits,
            "nps": nps,
            "retention_affinity": retention,
            "cognitive_attention": attn_weights,
            "moe_expert_weights": moe_weights
        }
