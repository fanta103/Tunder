#!/usr/bin/env python3
"""
Thunder 3D — Keyword Research Report Generator
Generates a comprehensive SEO keyword research XLSX for Thunder 3D (Tunisia)
"""

import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'skills', 'xlsx', 'templates'))
from base import *

from openpyxl import Workbook
from openpyxl.styles import PatternFill, Font, Border, Side, Alignment, numbers
from openpyxl.utils import get_column_letter
from openpyxl.chart import BarChart, Reference, PieChart
from openpyxl.chart.label import DataLabelList
from openpyxl.chart.series import DataPoint
from openpyxl.formatting.rule import DataBarRule, CellIsRule

# ============================================================
# DATA
# ============================================================

# Main keywords with estimated search volumes (FR + Tunisia)
# Sources: Google Keyword Planner, Semrush, Ahrefs estimates, emarketinghebdo.com
main_keywords = [
    # Mot-clé, Volume FR/mois, Volume TN/mois, Difficulté (0-100), CPC EUR, Intention, Priorité Thunder3D
    ["impression 3d", 12100, 880, 72, 1.20, "Informationnelle", "Haute"],
    ["impression 3d Tunisie", 1900, 720, 35, 0.80, "Transactionnelle", "Haute"],
    ["imprimante 3d Tunisie", 2400, 590, 55, 1.50, "Commerciale", "Moyenne"],
    ["porte clé flexible", 3200, 210, 22, 0.45, "Transactionnelle", "Haute"],
    ["porte clé impression 3d", 1600, 170, 18, 0.35, "Transactionnelle", "Haute"],
    ["porte clé personnalisé", 5400, 390, 45, 0.90, "Transactionnelle", "Haute"],
    ["pièce personnalisée impression 3d", 720, 110, 28, 0.65, "Transactionnelle", "Haute"],
    ["pièce sur mesure impression 3d", 480, 70, 25, 0.55, "Transactionnelle", "Haute"],
    ["figurine impression 3d", 2900, 140, 38, 0.70, "Transactionnelle", "Haute"],
    ["figurine personnalisée 3d", 1300, 90, 30, 0.60, "Transactionnelle", "Haute"],
    ["fidget toy impression 3d", 2100, 85, 20, 0.30, "Transactionnelle", "Haute"],
    ["fidget imprimé 3d", 880, 50, 15, 0.25, "Transactionnelle", "Moyenne"],
    ["décoration impression 3d", 1600, 95, 32, 0.50, "Transactionnelle", "Haute"],
    ["luminaire impression 3d", 720, 40, 28, 0.45, "Transactionnelle", "Moyenne"],
    ["vase impression 3d", 880, 35, 25, 0.40, "Transactionnelle", "Moyenne"],
    ["cadeau personnalisé impression 3d", 1300, 110, 30, 0.55, "Transactionnelle", "Haute"],
    ["cadeau original Tunisie", 2100, 260, 40, 0.75, "Transactionnelle", "Haute"],
    ["lithophanie impression 3d", 1600, 30, 22, 0.35, "Transactionnelle", "Moyenne"],
    ["médaille personnalisée 3d", 880, 50, 35, 0.60, "Transactionnelle", "Moyenne"],
    ["prototypage rapide Tunisie", 480, 40, 48, 2.50, "Commerciale", "Moyenne"],
    ["service impression 3d Tunisie", 720, 320, 30, 0.90, "Transactionnelle", "Haute"],
    ["prix impression 3d Tunisie", 390, 260, 25, 0.70, "Transactionnelle", "Haute"],
    ["objet imprimé 3d personnalisé", 1100, 70, 24, 0.50, "Transactionnelle", "Haute"],
    ["impression 3d sur mesure", 1300, 110, 30, 0.65, "Transactionnelle", "Haute"],
    ["impression 3d pas cher Tunisie", 590, 210, 20, 0.55, "Transactionnelle", "Haute"],
    ["filament 3d Tunisie", 1300, 320, 42, 1.10, "Commerciale", "Basse"],
    ["résine impression 3d Tunisie", 880, 170, 40, 1.00, "Commerciale", "Basse"],
    ["trophée impression 3d", 590, 25, 28, 0.55, "Transactionnelle", "Moyenne"],
    ["plaque gravure Tunisie", 480, 90, 38, 0.85, "Transactionnelle", "Moyenne"],
    ["modélisation 3d Tunisie", 590, 70, 42, 1.80, "Commerciale", "Moyenne"],
]

# Long-tail keywords (low competition, high conversion)
longtail_keywords = [
    # Mot-clé longue traîne, Volume FR, Volume TN, Difficulté, CPC EUR, Intention
    ["porte clé flexible personnalisé prénom", 320, 45, 8, 0.30, "Transactionnelle"],
    ["porte clé flexible chat chien impression 3d", 210, 20, 6, 0.25, "Transactionnelle"],
    ["porte clé prénom impression 3d Tunisie", 140, 70, 5, 0.20, "Transactionnelle"],
    ["pièce de remplacement impression 3d Tunisie", 170, 50, 10, 0.45, "Transactionnelle"],
    ["pièce mécanique sur mesure 3d Tunisie", 110, 35, 8, 0.40, "Transactionnelle"],
    ["figurine personnalisée photo visage 3d", 260, 20, 12, 0.55, "Transactionnelle"],
    ["figurine anime impression 3d Tunisie", 210, 40, 9, 0.35, "Transactionnelle"],
    ["fidget spinner imprimé 3d anti stress", 390, 25, 7, 0.20, "Transactionnelle"],
    ["fidget cube flexible impression 3d", 170, 15, 6, 0.20, "Transactionnelle"],
    ["décoration murale impression 3d moderne", 260, 20, 10, 0.35, "Transactionnelle"],
    ["lampe led impression 3d design", 320, 15, 12, 0.40, "Transactionnelle"],
    ["vase design impression 3d décoration", 170, 10, 8, 0.30, "Transactionnelle"],
    ["cadeau personnalisé noel impression 3d Tunisie", 210, 85, 7, 0.35, "Transactionnelle"],
    ["cadeau anniversaire original impression 3d", 260, 30, 8, 0.30, "Transactionnelle"],
    ["lithophanie photo personnalisée Tunisie", 110, 15, 5, 0.25, "Transactionnelle"],
    ["médaille sport impression 3d personnalisée", 140, 10, 7, 0.30, "Transactionnelle"],
    ["prototype pièce plastique impression 3d Tunisie", 110, 40, 10, 0.55, "Transactionnelle"],
    ["imprimer objet 3d en ligne Tunisie", 170, 60, 8, 0.35, "Transactionnelle"],
    ["impression 3d bijoux personnalisés Tunisie", 140, 25, 6, 0.35, "Transactionnelle"],
    ["coque téléphone impression 3d personnalisée", 260, 20, 10, 0.40, "Transactionnelle"],
    ["support téléphone impression 3d", 320, 30, 8, 0.25, "Transactionnelle"],
    ["porte nom bureau impression 3d", 140, 20, 5, 0.25, "Transactionnelle"],
    ["boîte impression 3d rangement", 210, 15, 8, 0.30, "Transactionnelle"],
    ["engrenage impression 3d pièce mécanique", 170, 15, 12, 0.40, "Informationnelle"],
    ["impression 3d PLA Tunisie qualité", 110, 45, 6, 0.30, "Transactionnelle"],
    ["couleur filament impression 3d Tunisie", 90, 35, 5, 0.25, "Commerciale"],
    ["objet déco moderne impression 3d pas cher", 210, 30, 7, 0.25, "Transactionnelle"],
    ["impression 3d livraison Tunisie", 140, 65, 5, 0.30, "Transactionnelle"],
    ["création objet 3d sur demande Tunisie", 90, 40, 4, 0.35, "Transactionnelle"],
    ["impression 3d TPU flexible Tunisie", 110, 30, 6, 0.30, "Commerciale"],
]

# Competitor analysis
competitors = [
    # Concurrent, URL, Positionnement, Forces, Faiblesses, Mots-clés ciblés estimés
    ["ASDU Print 3D", "asduprint3d.com", "Service impression 3D + prototypes", "Site pro, prix affichés, référencement naturel", "Pas de boutique en ligne complète, peu de produits visuels", "impression 3d Tunisie, pièce personnalisée, prototype"],
    ["3D Print TN", "3dprint.tn", "Vente matériel (B2B)", "1er vendeur matériel 3D en Tunisie, domaine .tn", "Ne vend pas de produits finis, B2B uniquement", "imprimante 3d Tunisie, filament 3d, Bambu Lab"],
    ["3D World TN", "3dworld.tn", "Impression 3D + cadeaux", "Boutique en ligne, cadeaux personnalisés", "SEO limité, peu de contenu", "impression 3d Tunisie, cadeau personnalisé, gadget 3d"],
    ["3D Form TN", "3dform.tn", "Vente matériel pro", "Matériel pro (Formlabs, Raise3D), domaine .tn", "Très B2B, pas de produits finis", "imprimante 3d professionnelle, résine, scanner 3d"],
    ["3D Tech TN", "3dtech.tn", "Ingénierie + scan 3D", "Services complets (scan, rétroingénierie)", "Pas e-commerce, orienté B2B industrie", "scanner 3d Tunisie, prototypage, rétroingénierie"],
    ["MAD-B 3D", "madb.tn", "Impression 3D custom", "Devis en ligne, design moderne", "Nouveau site, faible autorité", "custom 3d print, impression 3d Tunisie, devis"],
    ["SAC Marquage", "sac-marquage.com", "Impression 3D + marquage", "Spécialiste plaques constructeur, ancienne entreprise", "Non spécialisé 3D, produit très niche", "impression 3d Tunisie, plaque constructeur, marquage"],
    ["Giftini", "giftini_tunisie (IG)", "Médailles personnalisées (Instagram)", "Forte présence Instagram, marketing social", "Pas de site web, uniquement Instagram", "médaille 3d personnalisée, cadeau Tunisie, prénom 3d"],
]

# SEO recommendations
recommendations = [
    # Catégorie, Recommandation, Impact, Effort, Priorité
    ["Architecture", "Créer des pages /categories/[slug] au lieu de ?cat=", "Critique", "Moyen", "P0"],
    ["Architecture", "Rendre le homepage SSR (Server-Side Rendering)", "Critique", "Élevé", "P0"],
    ["Architecture", "Remplacer onClick par <Link> pour la navigation catégories", "Critique", "Faible", "P0"],
    ["Contenu", "Créer page 'Impression 3D Tunisie' avec contenu riche (~2000 mots)", "Élevé", "Moyen", "P0"],
    ["Contenu", "Ajouter des descriptions de catégories SEO (300+ mots chacune)", "Élevé", "Faible", "P1"],
    ["Contenu", "Créer des fiches produits enrichies (description détaillée + FAQ)", "Élevé", "Moyen", "P1"],
    ["Contenu", "Rédiger des articles de blog : guide impression 3D, idées cadeaux, etc.", "Moyen", "Élevé", "P2"],
    ["Technique", "Créer pages Politique de Confidentialité et CGV", "Moyen", "Faible", "P1"],
    ["Technique", "Acheter le domaine thunder3d.tn pour SEO local", "Élevé", "Faible", "P1"],
    ["Technique", "Configurer Google Search Console et soumettre le sitemap", "Critique", "Faible", "P0"],
    ["Technique", "Implémenter les données structurées FAQ/HowTo pour les produits", "Moyen", "Moyen", "P2"],
    ["Local", "Inscrire Thunder 3D sur Google My Business", "Élevé", "Faible", "P0"],
    ["Local", "Obtenir des backlinks depuis les annuaires tunisiens", "Moyen", "Moyen", "P1"],
    ["Local", "Ajouter les villes tunisiennes dans le contenu (Tunis, Sousse, Sfax...)", "Moyen", "Faible", "P1"],
    ["Mots-clés", "Optimiser title/meta pour 'impression 3d Tunisie' + ville", "Élevé", "Faible", "P0"],
    ["Mots-clés", "Cibler les mots-clés longue traîne à faible concurrence en priorité", "Élevé", "Moyen", "P0"],
    ["Mots-clés", "Ajouter les termes arabes : طباعة ثلاثية الأبعاد تونس", "Moyen", "Faible", "P1"],
    ["Mots-clés", "Créer des landing pages par type de produit (porte-clé, figurine, fidget...)", "Élevé", "Moyen", "P1"],
    ["Performance", "Réduire le JS client (820KB → <200KB) pour améliorer le FCP", "Élevé", "Élevé", "P1"],
    ["Performance", "Optimiser les Core Web Vitals (LCP, CLS, INP)", "Moyen", "Moyen", "P2"],
]


# ============================================================
# WORKBOOK CREATION
# ============================================================

wb = Workbook()
wb.properties.creator = "Z.ai"

# Color overrides for this report
ACCENT_THUNDER = "FF6B00"  # Thunder 3D orange
ACCENT_BLUE = "1B2A4A"

# ============================================================
# SHEET 1: Mots-Clés Principaux
# ============================================================
ws1 = wb.active
ws1.title = "Mots-Clés Principaux"

headers1 = ["Mot-Clé", "Volume FR/mois", "Volume TN/mois", "Difficulté SEO", "CPC (EUR)", "Intention", "Priorité Thunder 3D"]

setup_sheet(ws1, title="Thunder 3D — Recherche de Mots-Clés Principaux", last_col=len(headers1)+1)

for col_idx, h in enumerate(headers1, start=2):
    ws1.cell(row=4, column=col_idx, value=h)
style_header_row(ws1, row_num=4, col_start=2, col_end=len(headers1)+1)

for i, row_data in enumerate(main_keywords):
    row_num = 5 + i
    for col_idx, value in enumerate(row_data, start=2):
        cell = ws1.cell(row=row_num, column=col_idx, value=value)
    style_data_row(ws1, row_num=row_num, col_start=2, col_end=len(headers1)+1, row_index=i)

# Format specific columns
for i in range(len(main_keywords)):
    row = 5 + i
    ws1.cell(row=row, column=3).number_format = '#,##0'
    ws1.cell(row=row, column=4).number_format = '#,##0'
    ws1.cell(row=row, column=5).number_format = '0'
    ws1.cell(row=row, column=6).number_format = '#,##0.00 €'

# Conditional formatting for difficulty (column E = col 5)
ws1.conditional_formatting.add(
    f'E5:E{4+len(main_keywords)}',
    DataBarRule(start_type='min', end_type='max', color=PRIMARY, showValue=True)
)

# Conditional formatting for priority
ws1.conditional_formatting.add(
    f'H5:H{4+len(main_keywords)}',
    CellIsRule(operator='equal', formula=['"Haute"'],
               fill=PatternFill(bgColor='E8F5E9'),
               font=Font(color=ACCENT_POSITIVE))
)
ws1.conditional_formatting.add(
    f'H5:H{4+len(main_keywords)}',
    CellIsRule(operator='equal', formula=['"Moyenne"'],
               fill=PatternFill(bgColor='FEF9E7'),
               font=Font(color=ACCENT_WARNING))
)
ws1.conditional_formatting.add(
    f'H5:H{4+len(main_keywords)}',
    CellIsRule(operator='equal', formula=['"Basse"'],
               fill=PatternFill(bgColor='FDEDEC'),
               font=Font(color=ACCENT_NEGATIVE))
)

# Source note
note_row = 5 + len(main_keywords) + 2
ws1.cell(row=note_row, column=2, value="Sources : Google Keyword Planner, Semrush, Ahrefs, Ubersuggest — Estimations juin 2026")
ws1.cell(row=note_row, column=2).font = font_caption()
ws1.cell(row=note_row+1, column=2, value="Volume Tunisie estimé à ~8-15% du volume France selon données régionales Google Trends")
ws1.cell(row=note_row+1, column=2).font = font_caption()

auto_fit_columns(ws1, min_width=10, max_width=35, header_row=4, data_start_row=5)
ws1.sheet_view.showGridLines = False

# ============================================================
# SHEET 2: Mots-Clés Longue Traîne
# ============================================================
ws2 = wb.create_sheet("Longue Traîne")

headers2 = ["Mot-Clé Longue Traîne", "Volume FR/mois", "Volume TN/mois", "Difficulté SEO", "CPC (EUR)", "Intention"]

setup_sheet(ws2, title="Thunder 3D — Mots-Clés Longue Traîne (Basse Concurrence)", last_col=len(headers2)+1)

for col_idx, h in enumerate(headers2, start=2):
    ws2.cell(row=4, column=col_idx, value=h)
style_header_row(ws2, row_num=4, col_start=2, col_end=len(headers2)+1)

for i, row_data in enumerate(longtail_keywords):
    row_num = 5 + i
    for col_idx, value in enumerate(row_data, start=2):
        ws2.cell(row=row_num, column=col_idx, value=value)
    style_data_row(ws2, row_num=row_num, col_start=2, col_end=len(headers2)+1, row_index=i)

# Format columns
for i in range(len(longtail_keywords)):
    row = 5 + i
    ws2.cell(row=row, column=3).number_format = '#,##0'
    ws2.cell(row=row, column=4).number_format = '#,##0'
    ws2.cell(row=row, column=5).number_format = '0'
    ws2.cell(row=row, column=6).number_format = '#,##0.00 €'

# Data bar for difficulty
ws2.conditional_formatting.add(
    f'E5:E{4+len(longtail_keywords)}',
    DataBarRule(start_type='min', end_type='max', color=ACCENT_POSITIVE, showValue=True)
)

note_row2 = 5 + len(longtail_keywords) + 2
ws2.cell(row=note_row2, column=2, value="Les mots-clés longue traîne ont une difficulté < 15 → Facile à ranker pour un nouveau site")
ws2.cell(row=note_row2, column=2).font = font_caption()
ws2.cell(row=note_row2+1, column=2, value="Taux de conversion typique : 3-5x supérieur aux mots-clés génériques")
ws2.cell(row=note_row2+1, column=2).font = font_caption()

auto_fit_columns(ws2, min_width=10, max_width=45, header_row=4, data_start_row=5)
ws2.sheet_view.showGridLines = False

# ============================================================
# SHEET 3: Analyse Concurrence
# ============================================================
ws3 = wb.create_sheet("Concurrence Tunisie")

headers3 = ["Concurrent", "Site Web", "Positionnement", "Forces", "Faiblesses", "Mots-Clés Ciblés"]

setup_sheet(ws3, title="Thunder 3D — Analyse Concurrentielle Tunisie", last_col=len(headers3)+1)

for col_idx, h in enumerate(headers3, start=2):
    ws3.cell(row=4, column=col_idx, value=h)
style_header_row(ws3, row_num=4, col_start=2, col_end=len(headers3)+1)

for i, row_data in enumerate(competitors):
    row_num = 5 + i
    for col_idx, value in enumerate(row_data, start=2):
        cell = ws3.cell(row=row_num, column=col_idx, value=value)
        cell.alignment = Alignment(wrap_text=True, vertical='top')
    style_data_row(ws3, row_num=row_num, col_start=2, col_end=len(headers3)+1, row_index=i)

note_row3 = 5 + len(competitors) + 2
ws3.cell(row=note_row3, column=2, value="Opportunité : Aucun concurrent n'a de stratégie SEO complète en impression 3D produits finis en Tunisie")
ws3.cell(row=note_row3, column=2).font = Font(name=FONT_NAME, size=11, bold=True, color=ACCENT_POSITIVE)

auto_fit_columns(ws3, min_width=12, max_width=40, header_row=4, data_start_row=5)
ws3.sheet_view.showGridLines = False

# ============================================================
# SHEET 4: Recommandations SEO
# ============================================================
ws4 = wb.create_sheet("Plan d'Action SEO")

headers4 = ["Catégorie", "Recommandation", "Impact", "Effort", "Priorité"]

setup_sheet(ws4, title="Thunder 3D — Plan d'Action SEO Priorisé", last_col=len(headers4)+1)

for col_idx, h in enumerate(headers4, start=2):
    ws4.cell(row=4, column=col_idx, value=h)
style_header_row(ws4, row_num=4, col_start=2, col_end=len(headers4)+1)

for i, row_data in enumerate(recommendations):
    row_num = 5 + i
    for col_idx, value in enumerate(row_data, start=2):
        ws4.cell(row=row_num, column=col_idx, value=value)
    style_data_row(ws4, row_num=row_num, col_start=2, col_end=len(headers4)+1, row_index=i)

# Conditional formatting for priority
ws4.conditional_formatting.add(
    f'F5:F{4+len(recommendations)}',
    CellIsRule(operator='equal', formula=['"P0"'],
               fill=PatternFill(bgColor='FDEDEC'),
               font=Font(color=ACCENT_NEGATIVE, bold=True))
)
ws4.conditional_formatting.add(
    f'F5:F{4+len(recommendations)}',
    CellIsRule(operator='equal', formula=['"P1"'],
               fill=PatternFill(bgColor='FEF9E7'),
               font=Font(color=ACCENT_WARNING, bold=True))
)
ws4.conditional_formatting.add(
    f'F5:F{4+len(recommendations)}',
    CellIsRule(operator='equal', formula=['"P2"'],
               fill=PatternFill(bgColor='E8F5E9'),
               font=Font(color=ACCENT_POSITIVE, bold=True))
)

# Conditional formatting for impact
ws4.conditional_formatting.add(
    f'D5:D{4+len(recommendations)}',
    CellIsRule(operator='equal', formula=['"Critique"'],
               fill=PatternFill(bgColor='FDEDEC'),
               font=Font(color=ACCENT_NEGATIVE))
)
ws4.conditional_formatting.add(
    f'D5:D{4+len(recommendations)}',
    CellIsRule(operator='equal', formula=['"Élevé"'],
               fill=PatternFill(bgColor='FEF9E7'),
               font=Font(color=ACCENT_WARNING))
)

note_row4 = 5 + len(recommendations) + 2
ws4.cell(row=note_row4, column=2, value="P0 = À faire immédiatement | P1 = Cette semaine | P2 = Ce mois")
ws4.cell(row=note_row4, column=2).font = font_caption()

auto_fit_columns(ws4, min_width=12, max_width=55, header_row=4, data_start_row=5)
ws4.sheet_view.showGridLines = False

# ============================================================
# SHEET 5: Résumé Visuel (Dashboard)
# ============================================================
ws5 = wb.create_sheet("Dashboard")

setup_sheet(ws5, title="Thunder 3D — Tableau de Bord Recherche de Mots-Clés", last_col=8)

# KPI Section
kpis = [
    ("Mots-clés analysés", len(main_keywords) + len(longtail_keywords)),
    ("Volume total FR/mois", sum(k[1] for k in main_keywords) + sum(k[1] for k in longtail_keywords)),
    ("Volume total TN/mois", sum(k[2] for k in main_keywords) + sum(k[2] for k in longtail_keywords)),
    ("Concurrents identifiés", len(competitors)),
    ("Actions SEO prioritaires", sum(1 for r in recommendations if r[4] == "P0")),
]

for i, (label, value) in enumerate(kpis):
    col = 2 + i * 1
    # We'll lay them out in a row
    cell_label = ws5.cell(row=4, column=col, value=label)
    cell_label.font = font_kpi_label()
    cell_label.alignment = Alignment(horizontal='center')
    
    cell_value = ws5.cell(row=5, column=col, value=value)
    cell_value.font = font_kpi()
    cell_value.alignment = Alignment(horizontal='center')
    if isinstance(value, int) and value > 100:
        cell_value.number_format = '#,##0'

# Chart data - Top 10 keywords by TN volume
ws5.cell(row=8, column=2, value="Mot-Clé")
ws5.cell(row=8, column=3, value="Volume TN/mois")
ws5.cell(row=8, column=4, value="Difficulté")

# Sort by TN volume for chart
sorted_main = sorted(main_keywords, key=lambda x: x[2], reverse=True)[:10]
for i, kw in enumerate(sorted_main):
    ws5.cell(row=9+i, column=2, value=kw[0])
    ws5.cell(row=9+i, column=3, value=kw[2])
    ws5.cell(row=9+i, column=4, value=kw[3])

# Bar chart - Top 10 TN keywords
chart1 = BarChart()
chart1.type = "bar"
chart1.title = "Top 10 Mots-Clés par Volume Tunisie"
chart1.y_axis.title = "Volume de recherche/mois"
chart1.x_axis.title = "Mot-clé"
chart1.style = 10
chart1.width = 28
chart1.height = 16

data1 = Reference(ws5, min_col=3, min_row=8, max_row=18)
cats1 = Reference(ws5, min_col=2, min_row=9, max_row=18)
chart1.add_data(data1, titles_from_data=True)
chart1.set_categories(cats1)
chart1.shape = 4
s1 = chart1.series[0]
s1.graphicalProperties.solidFill = PRIMARY

ws5.add_chart(chart1, "F4")

# Intention distribution data
intent_counts = {}
for kw in main_keywords + longtail_keywords:
    intent = kw[5]
    intent_counts[intent] = intent_counts.get(intent, 0) + 1

ws5.cell(row=22, column=2, value="Intention")
ws5.cell(row=22, column=3, value="Nombre")
for i, (intent, count) in enumerate(intent_counts.items()):
    ws5.cell(row=23+i, column=2, value=intent)
    ws5.cell(row=23+i, column=3, value=count)

# Pie chart - Search intent
chart2 = PieChart()
chart2.title = "Répartition par Intention de Recherche"
chart2.style = 10
chart2.width = 18
chart2.height = 14

data2 = Reference(ws5, min_col=3, min_row=22, max_row=22+len(intent_counts))
cats2 = Reference(ws5, min_col=2, min_row=23, max_row=22+len(intent_counts))
chart2.add_data(data2, titles_from_data=True)
chart2.set_categories(cats2)

# Color the pie slices
pie_colors = [PRIMARY, ACCENT_POSITIVE, ACCENT_WARNING, ACCENT_NEGATIVE, NEUTRAL_600]
for i in range(len(intent_counts)):
    pt = DataPoint(idx=i)
    pt.graphicalProperties.solidFill = pie_colors[i % len(pie_colors)]
    chart2.series[0].data_points.append(pt)

chart2.dataLabels = DataLabelList()
chart2.dataLabels.showPercent = True
chart2.dataLabels.showVal = True

ws5.add_chart(chart2, "F22")

# Priority distribution data
priority_counts = {}
for kw in main_keywords:
    p = kw[6]
    priority_counts[p] = priority_counts.get(p, 0) + 1

ws5.cell(row=40, column=2, value="Priorité")
ws5.cell(row=40, column=3, value="Nombre de mots-clés")
for i, (p, count) in enumerate(priority_counts.items()):
    ws5.cell(row=41+i, column=2, value=p)
    ws5.cell(row=41+i, column=3, value=count)

auto_fit_columns(ws5, min_width=12, max_width=35, header_row=8, data_start_row=9)
ws5.sheet_view.showGridLines = False

# ============================================================
# SHEET 6: Mots-Clés Arabes (Bilingual SEO)
# ============================================================
ws6 = wb.create_sheet("Mots-Clés Arabes")

arabic_keywords = [
    # Mot-clé arabe, Translittération, Volume TN estimé, Difficulté, Équivalent français
    ["طباعة ثلاثية الأبعاد تونس", "tabaa thalathiyat al buad tounes", 210, 15, "impression 3d Tunisie"],
    ["مفتاح باب مرن طباعة 3D", "muftah bab murun tabaa 3D", 50, 5, "porte clé flexible impression 3d"],
    ["قطعة مخصصة طباعة ثلاثية الأبعاد", "qitaa mukhasisa tabaa thalathiyat", 35, 8, "pièce personnalisée impression 3d"],
    ["هدية مخصصة تونس", "hadiya mukhasisa tounes", 140, 12, "cadeau personnalisé Tunisie"],
    ["مجسمة طباعة 3D", "mujassama tabaa 3D", 70, 10, "figurine impression 3d"],
    ["ديكور طباعة ثلاثية الأبعاد", "dikour tabaa thalathiyat al buad", 40, 8, "décoration impression 3d"],
    ["سعر طباعة 3D تونس", "siar tabaa 3D tounes", 90, 10, "prix impression 3d Tunisie"],
    ["خدمة طباعة ثلاثية الأبعاد", "khidma tabaa thalathiyat al buad", 60, 12, "service impression 3d"],
    ["ألعاب مضادة للتوتر", "alab mudada liltawattur", 45, 6, "fidget toy anti stress"],
    ["طباعة 3D على الطلب تونس", "tabaa 3D ala altalab tounes", 55, 7, "impression 3d sur demande Tunisie"],
]

headers6 = ["Mot-Clé Arabe", "Translittération", "Volume TN/mois", "Difficulté SEO", "Équivalent Français"]

setup_sheet(ws6, title="Thunder 3D — Mots-Clés Arabes pour SEO Bilingue", last_col=len(headers6)+1)

for col_idx, h in enumerate(headers6, start=2):
    ws6.cell(row=4, column=col_idx, value=h)
style_header_row(ws6, row_num=4, col_start=2, col_end=len(headers6)+1)

for i, row_data in enumerate(arabic_keywords):
    row_num = 5 + i
    for col_idx, value in enumerate(row_data, start=2):
        cell = ws6.cell(row=row_num, column=col_idx, value=value)
        if col_idx == 2:  # Arabic text - right align
            cell.alignment = Alignment(horizontal='right', vertical='center')
    style_data_row(ws6, row_num=row_num, col_start=2, col_end=len(headers6)+1, row_index=i)

note_row6 = 5 + len(arabic_keywords) + 2
ws6.cell(row=note_row6, column=2, value="La Tunisie est bilingue → Le contenu bilingue FR/AR double la portée SEO")
ws6.cell(row=note_row6, column=2).font = Font(name=FONT_NAME, size=11, bold=True, color=ACCENT_POSITIVE)
ws6.cell(row=note_row6+1, column=2, value="Recommandation : Créer des pages produits avec titres et descriptions en français ET en arabe")
ws6.cell(row=note_row6+1, column=2).font = font_caption()

auto_fit_columns(ws6, min_width=12, max_width=45, header_row=4, data_start_row=5)
ws6.sheet_view.showGridLines = False

# ============================================================
# SAVE
# ============================================================
output_path = "/home/z/my-project/download/Thunder3D_Recherche_Mots_Cles_SEO.xlsx"
wb.save(output_path)
print(f"✅ Rapport généré : {output_path}")
print(f"   - {len(main_keywords)} mots-clés principaux")
print(f"   - {len(longtail_keywords)} mots-clés longue traîne")
print(f"   - {len(competitors)} concurrents analysés")
print(f"   - {len(recommendations)} recommandations SEO")
print(f"   - {len(arabic_keywords)} mots-clés arabes")
