import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import inch, mm
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily

# Register fonts
pdfmetrics.registerFont(TTFont('LiberationSerif', '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'))
pdfmetrics.registerFont(TTFont('LiberationSerif-Bold', '/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf'))
pdfmetrics.registerFont(TTFont('DejaVuSans', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'))
pdfmetrics.registerFont(TTFont('DejaVuSans-Bold', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'))
registerFontFamily('LiberationSerif', normal='LiberationSerif', bold='LiberationSerif-Bold')
registerFontFamily('DejaVuSans', normal='DejaVuSans', bold='DejaVuSans-Bold')

# Palette
ACCENT = colors.HexColor('#5631c4')
TEXT_PRIMARY = colors.HexColor('#242627')
TEXT_MUTED = colors.HexColor('#83898f')
BG_SURFACE = colors.HexColor('#d8dde2')
BG_PAGE = colors.HexColor('#edeff1')
RED_CRITICAL = colors.HexColor('#dc2626')
ORANGE_HIGH = colors.HexColor('#ea580c')
YELLOW_MED = colors.HexColor('#ca8a04')
GREEN_LOW = colors.HexColor('#16a34a')

# Styles
title_style = ParagraphStyle('Title', fontName='LiberationSerif', fontSize=28, leading=36, textColor=ACCENT, alignment=TA_CENTER, spaceAfter=6)
subtitle_style = ParagraphStyle('Subtitle', fontName='LiberationSerif', fontSize=14, leading=20, textColor=TEXT_MUTED, alignment=TA_CENTER, spaceAfter=24)
h1_style = ParagraphStyle('H1', fontName='LiberationSerif', fontSize=18, leading=24, textColor=ACCENT, spaceBefore=18, spaceAfter=10)
h2_style = ParagraphStyle('H2', fontName='LiberationSerif', fontSize=14, leading=18, textColor=TEXT_PRIMARY, spaceBefore=12, spaceAfter=6)
body_style = ParagraphStyle('Body', fontName='LiberationSerif', fontSize=10.5, leading=16, textColor=TEXT_PRIMARY, alignment=TA_JUSTIFY, spaceAfter=6)
muted_style = ParagraphStyle('Muted', fontName='LiberationSerif', fontSize=9, leading=13, textColor=TEXT_MUTED, spaceAfter=4)
header_cell = ParagraphStyle('HCell', fontName='LiberationSerif', fontSize=9.5, leading=13, textColor=colors.white, alignment=TA_CENTER)
cell_style = ParagraphStyle('Cell', fontName='LiberationSerif', fontSize=9, leading=12, textColor=TEXT_PRIMARY)
cell_center = ParagraphStyle('CellC', fontName='LiberationSerif', fontSize=9, leading=12, textColor=TEXT_PRIMARY, alignment=TA_CENTER)
severity_cell = ParagraphStyle('SevCell', fontName='LiberationSerif', fontSize=9, leading=12, alignment=TA_CENTER)

# Build document
output_path = '/home/z/my-project/download/Thunder3D_Audit_Rapport.pdf'
doc = SimpleDocTemplate(output_path, pagesize=A4, leftMargin=1.2*inch, rightMargin=1.2*inch, topMargin=1*inch, bottomMargin=1*inch)
story = []

# Cover
story.append(Spacer(1, 120))
story.append(Paragraph('<b>Rapport d\'Audit</b>', title_style))
story.append(Paragraph('<b>Thunder 3D</b>', ParagraphStyle('TitleBrand', fontName='LiberationSerif', fontSize=22, leading=28, textColor=TEXT_PRIMARY, alignment=TA_CENTER, spaceAfter=8)))
story.append(Spacer(1, 12))
story.append(Paragraph('Securite, Bugs, Anomalies et Ameliorations', subtitle_style))
story.append(Spacer(1, 20))
story.append(Paragraph('5 Juin 2026', ParagraphStyle('Date', fontName='LiberationSerif', fontSize=11, textColor=TEXT_MUTED, alignment=TA_CENTER)))
story.append(Paragraph('thunder3d.vercel.app', ParagraphStyle('URL', fontName='LiberationSerif', fontSize=11, textColor=ACCENT, alignment=TA_CENTER, spaceAfter=40)))

# Summary table
summary_data = [
    [Paragraph('<b>Categorie</b>', header_cell), Paragraph('<b>Critique</b>', header_cell), Paragraph('<b>Eleve</b>', header_cell), Paragraph('<b>Moyen</b>', header_cell), Paragraph('<b>Faible</b>', header_cell), Paragraph('<b>Total</b>', header_cell)],
    [Paragraph('Securite', cell_style), Paragraph('3', severity_cell), Paragraph('5', severity_cell), Paragraph('6', severity_cell), Paragraph('5', severity_cell), Paragraph('19', severity_cell)],
    [Paragraph('Bugs / Anomalies', cell_style), Paragraph('4', severity_cell), Paragraph('8', severity_cell), Paragraph('13', severity_cell), Paragraph('10', severity_cell), Paragraph('35', severity_cell)],
    [Paragraph('<b>Total</b>', cell_style), Paragraph('<b>7</b>', severity_cell), Paragraph('<b>13</b>', severity_cell), Paragraph('<b>19</b>', severity_cell), Paragraph('<b>15</b>', severity_cell), Paragraph('<b>54</b>', severity_cell)],
]
avail_w = A4[0] - 2.4*inch
t = Table(summary_data, colWidths=[avail_w*0.28, avail_w*0.14, avail_w*0.14, avail_w*0.14, avail_w*0.14, avail_w*0.16], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), ACCENT),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('BACKGROUND', (0, 1), (-1, 1), colors.white),
    ('BACKGROUND', (0, 2), (-1, 2), BG_SURFACE),
    ('BACKGROUND', (0, 3), (-1, 3), colors.white),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ('TOPPADDING', (0, 0), (-1, -1), 6),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ('LEFTPADDING', (0, 0), (-1, -1), 6),
    ('RIGHTPADDING', (0, 0), (-1, -1), 6),
]))
story.append(t)
story.append(Spacer(1, 20))
story.append(Paragraph('Ce rapport presente l\'audit complet du site Thunder 3D couvrant la securite, les bugs, les anomalies et les ameliorations recommandees. Chaque probleme est classee par severite avec une description detaillee et une solution proposee.', body_style))

story.append(PageBreak())

# === SECTION 1: SECURITY ===
story.append(Paragraph('<b>1. Audit de Securite</b>', h1_style))
story.append(Paragraph('L\'audit de securite a revele 19 vulnerabilites dont 3 critiques qui necessitent une correction immediate. Les problemes les plus graves concernent l\'exposition de donnees personnelles clients et la manipulation de prix sans verification serveur.', body_style))

# Critical security
story.append(Paragraph('<b>1.1 Vulnerabilites Critiques (3)</b>', h2_style))

sec_critical = [
    [Paragraph('<b>ID</b>', header_cell), Paragraph('<b>Probleme</b>', header_cell), Paragraph('<b>Fichier</b>', header_cell), Paragraph('<b>Impact</b>', header_cell)],
    [Paragraph('C-1', cell_center), Paragraph('Acces non authentifie a toutes les commandes clients (PII exposee)', cell_style), Paragraph('api/orders/route.ts', cell_style), Paragraph('Fuite complete de donnees personnelles (noms, telephones, adresses)', cell_style)],
    [Paragraph('C-2', cell_center), Paragraph('Manipulation de prix sans verification serveur', cell_style), Paragraph('api/orders/route.ts', cell_style), Paragraph('Commandes a prix arbitrairement bas - perte financiere directe', cell_style)],
    [Paragraph('C-3', cell_center), Paragraph('Meme manipulation via /api/send-order-email', cell_style), Paragraph('api/send-order-email/route.ts', cell_style), Paragraph('Prix manipules + email de confirmation avec faux prix', cell_style)],
]
t = Table(sec_critical, colWidths=[avail_w*0.08, avail_w*0.37, avail_w*0.25, avail_w*0.30], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), RED_CRITICAL),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('BACKGROUND', (0, 1), (-1, 1), colors.white),
    ('BACKGROUND', (0, 2), (-1, 2), BG_SURFACE),
    ('BACKGROUND', (0, 3), (-1, 3), colors.white),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ('TOPPADDING', (0, 0), (-1, -1), 5),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ('LEFTPADDING', (0, 0), (-1, -1), 5),
    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
]))
story.append(t)
story.append(Spacer(1, 10))
story.append(Paragraph('<b>Solutions recommandees :</b> Pour C-1, ajouter une verification admin auth sur GET /api/orders. Pour C-2 et C-3, recalculer les prix serveur a partir de la base de donnees avant de creer la commande. Ne jamais faire confiance aux prix envoyes par le client.', body_style))

# High security
story.append(Paragraph('<b>1.2 Vulnerabilites Elevees (5)</b>', h2_style))

sec_high = [
    [Paragraph('<b>ID</b>', header_cell), Paragraph('<b>Probleme</b>', header_cell), Paragraph('<b>Solution</b>', header_cell)],
    [Paragraph('H-1', cell_center), Paragraph('Aucun rate limiting sur les endpoints API (chat, commandes, avis)', cell_style), Paragraph('Implementer @upstash/ratelimit ou rate limiter IP-based', cell_style)],
    [Paragraph('H-2', cell_center), Paragraph('Chat API vulnerable au prompt injection et abus de couts', cell_style), Paragraph('Limiter le tableau messages a 15 entrees, filtrer les reponses', cell_style)],
    [Paragraph('H-3', cell_center), Paragraph('Auth reels bypass quand ADMIN_SECRET non defini', cell_style), Paragraph('Corriger le pattern : if (!adminSecret || token !== adminSecret)', cell_style)],
    [Paragraph('H-4', cell_center), Paragraph('Mode dev bypass toute l\'authentification admin', cell_style), Paragraph('Supprimer le bypass dev du middleware, exiger ADMIN_SECRET', cell_style)],
    [Paragraph('H-5', cell_center), Paragraph('Pas de Content-Security-Policy header', cell_style), Paragraph('Ajouter CSP: default-src self; script-src self unsafe-inline...', cell_style)],
]
t = Table(sec_high, colWidths=[avail_w*0.08, avail_w*0.42, avail_w*0.50], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), ORANGE_HIGH),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('BACKGROUND', (0, 1), (-1, 1), colors.white),
    ('BACKGROUND', (0, 2), (-1, 2), BG_SURFACE),
    ('BACKGROUND', (0, 3), (-1, 3), colors.white),
    ('BACKGROUND', (0, 4), (-1, 4), BG_SURFACE),
    ('BACKGROUND', (0, 5), (-1, 5), colors.white),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ('TOPPADDING', (0, 0), (-1, -1), 5),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ('LEFTPADDING', (0, 0), (-1, -1), 5),
    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
]))
story.append(t)
story.append(Spacer(1, 10))

# Medium security
story.append(Paragraph('<b>1.3 Vulnerabilites Moyennes (6)</b>', h2_style))
sec_medium_items = [
    ('M-1', 'Stock manipulable cote client via localStorage/Zustand', 'Valider le stock serveur lors de la creation de commande'),
    ('M-2', 'Token admin stocke dans localStorage (volable par XSS)', 'Utiliser un cookie httpOnly pour l\'auth admin'),
    ('M-3', 'Proxy Cloudinary peut etre abuse (SSRF-lite)', 'Whitelister les domaines autorises pour le fetch proxy'),
    ('M-4', 'Tokens CDN auth_key exposes dans le code source', 'Deplacer les URLs dans la base de donnees'),
    ('M-5', 'Tableau messages du chat non limite en longueur', 'Ajouter: if (messages.length > 15) return 400'),
    ('M-6', 'Pas de validation des items individuels dans les commandes', 'Valider structure, longueur, et types de chaque item'),
]
sec_med_data = [[Paragraph('<b>ID</b>', header_cell), Paragraph('<b>Probleme</b>', header_cell), Paragraph('<b>Solution</b>', header_cell)]]
for i, (sid, prob, sol) in enumerate(sec_medium_items):
    sec_med_data.append([Paragraph(sid, cell_center), Paragraph(prob, cell_style), Paragraph(sol, cell_style)])
t = Table(sec_med_data, colWidths=[avail_w*0.08, avail_w*0.42, avail_w*0.50], hAlign='CENTER')
row_colors = [colors.white if i % 2 == 1 else BG_SURFACE for i in range(len(sec_med_data))]
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), YELLOW_MED),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ('TOPPADDING', (0, 0), (-1, -1), 5),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ('LEFTPADDING', (0, 0), (-1, -1), 5),
    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
] + [('BACKGROUND', (0, i), (-1, i), row_colors[i]) for i in range(1, len(sec_med_data))]))
story.append(t)

story.append(PageBreak())

# === SECTION 2: BUGS ===
story.append(Paragraph('<b>2. Bugs et Anomalies</b>', h1_style))
story.append(Paragraph('L\'audit a identifie 35 bugs couvrant des problemes de logique, de donnees, d\'interface utilisateur, de conditions de course et d\'hydration. Les 4 bugs critiques necessitent une attention immediate pour garantir la stabilite du site.', body_style))

# Critical bugs
story.append(Paragraph('<b>2.1 Bugs Critiques (4)</b>', h2_style))

bug_critical = [
    [Paragraph('<b>ID</b>', header_cell), Paragraph('<b>Type</b>', header_cell), Paragraph('<b>Probleme</b>', header_cell), Paragraph('<b>Solution</b>', header_cell)],
    [Paragraph('#1', cell_center), Paragraph('RACE/DATA', cell_center), Paragraph('Stock desynchronise client/serveur -Etat par defaut a 10 unités pour produits inconnus - donnees persistees ecrasent donnees fraiches', cell_style), Paragraph('Inverser l\'ordre du merge dans initStock, remplacer ?? 10 par ?? 0, valider le stock serveur', cell_style)],
    [Paragraph('#2', cell_center), Paragraph('HYDRATION', cell_center), Paragraph('setState pendant le render dans ProductModal - anti-pattern React causant des re-rendus infinis potentiels', cell_style), Paragraph('Deplacer les resets dans useEffect keyed sur product.id, ou ajouter key={product.id}', cell_style)],
    [Paragraph('#3', cell_center), Paragraph('HYDRATION', cell_center), Paragraph('I18n mismatch quand locale arabe - serveur rend en francais, client en arabe - flash LTR vers RTL', cell_style), Paragraph('Utiliser suppressHydrationWarning, lire la locale depuis cookie/URL serveur', cell_style)],
    [Paragraph('#4', cell_center), Paragraph('EDGE CASE', cell_center), Paragraph('Pas d\'Error Boundary - un crash dans un composant dynamique fait planter toute la page', cell_style), Paragraph('Wrapper chaque import dynamique et HomeClient avec des Error Boundaries', cell_style)],
]
t = Table(bug_critical, colWidths=[avail_w*0.06, avail_w*0.12, avail_w*0.42, avail_w*0.40], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), RED_CRITICAL),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('BACKGROUND', (0, 1), (-1, 1), colors.white),
    ('BACKGROUND', (0, 2), (-1, 2), BG_SURFACE),
    ('BACKGROUND', (0, 3), (-1, 3), colors.white),
    ('BACKGROUND', (0, 4), (-1, 4), BG_SURFACE),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ('TOPPADDING', (0, 0), (-1, -1), 5),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ('LEFTPADDING', (0, 0), (-1, -1), 5),
    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
]))
story.append(t)
story.append(Spacer(1, 12))

# High bugs
story.append(Paragraph('<b>2.2 Bugs Eleves (8)</b>', h2_style))

bug_high = [
    [Paragraph('<b>ID</b>', header_cell), Paragraph('<b>Probleme</b>', header_cell), Paragraph('<b>Solution</b>', header_cell)],
    [Paragraph('#5', cell_center), Paragraph('Pack Speciale utilise Date.now() comme ID produit - non tracable en DB', cell_style), Paragraph('Utiliser un ID deterministe negatif (ex: -1 pour cadeau)', cell_style)],
    [Paragraph('#6', cell_center), Paragraph('initStock merge ordre inverse - donnees persistees ecrasent donnees fraiches', cell_style), Paragraph('Inverser: { ...current, ...stockMap } pour que le serveur gagne', cell_style)],
    [Paragraph('#7', cell_center), Paragraph('Page produit utilise product.stock statique sans sync avec Zustand', cell_style), Paragraph('Importer getStock depuis le store et l\'utiliser', cell_style)],
    [Paragraph('#8', cell_center), Paragraph('Timer popup panier abandonne reset a chaque changement de cartCount', cell_style), Paragraph('Tracker si le timer a deja demarre via un ref', cell_style)],
    [Paragraph('#9', cell_center), Paragraph('Formulaires de facturation dupliques avec logique inconsistante (cart vs modal)', cell_style), Paragraph('Extraire un composant BillingForm partage', cell_style)],
    [Paragraph('#10', cell_center), Paragraph('API avis sans rate limiting ni protection anti-spam', cell_style), Paragraph('Ajouter rate limit (3/heure/IP), valider productId', cell_style)],
    [Paragraph('#11', cell_center), Paragraph('Modele Order manque customerEmail - email perdu si envoi echoue', cell_style), Paragraph('Ajouter customerEmail et customerAddress au schema', cell_style)],
    [Paragraph('#12', cell_center), Paragraph('Pages categories/produits sans Navbar - utilisateur perdu', cell_style), Paragraph('Ajouter le composant Navbar dans ces pages', cell_style)],
]
t = Table(bug_high, colWidths=[avail_w*0.06, avail_w*0.47, avail_w*0.47], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), ORANGE_HIGH),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('BACKGROUND', (0, 1), (-1, 1), colors.white),
    ('BACKGROUND', (0, 2), (-1, 2), BG_SURFACE),
    ('BACKGROUND', (0, 3), (-1, 3), colors.white),
    ('BACKGROUND', (0, 4), (-1, 4), BG_SURFACE),
    ('BACKGROUND', (0, 5), (-1, 5), colors.white),
    ('BACKGROUND', (0, 6), (-1, 6), BG_SURFACE),
    ('BACKGROUND', (0, 7), (-1, 7), colors.white),
    ('BACKGROUND', (0, 8), (-1, 8), BG_SURFACE),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ('TOPPADDING', (0, 0), (-1, -1), 5),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ('LEFTPADDING', (0, 0), (-1, -1), 5),
    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
]))
story.append(t)

story.append(PageBreak())

# Medium bugs
story.append(Paragraph('<b>2.3 Bugs Moyens (13 - selection)</b>', h2_style))

bug_medium = [
    [Paragraph('<b>ID</b>', header_cell), Paragraph('<b>Probleme</b>', header_cell), Paragraph('<b>Solution</b>', header_cell)],
    [Paragraph('#13', cell_center), Paragraph('useSiteData isLoading bloque tout si UNE seule requete est lente', cell_style), Paragraph('Gater seulement sur products + categories, laisser les autres charger independamment', cell_style)],
    [Paragraph('#14', cell_center), Paragraph('mobileCategories useMemo ne depend pas de locale - pills restent dans l\'ancienne langue', cell_style), Paragraph('Ajouter locale aux dependances du useMemo', cell_style)],
    [Paragraph('#15', cell_center), Paragraph('Breadcrumb page produit affiche l\'ID brut (keychain) au lieu du nom', cell_style), Paragraph('Utiliser getCategorySEOById pour le nom et le slug', cell_style)],
    [Paragraph('#16', cell_center), Paragraph('Page produit a des strings hardcoded en francais, pas de i18n', cell_style), Paragraph('Ajouter les cles i18n et utiliser t()', cell_style)],
    [Paragraph('#17', cell_center), Paragraph('URL ?lang= pollue les URLs et cree du contenu duplique SEO', cell_style), Paragraph('Utiliser des cookies au lieu de parametres URL pour la locale', cell_style)],
    [Paragraph('#19', cell_center), Paragraph('Reels fetch tous les produits avec donnees completes juste pour trouver les videos', cell_style), Paragraph('Creer endpoint /api/products/with-videos leger', cell_style)],
    [Paragraph('#20', cell_center), Paragraph('Pack Speciale ne verifie pas le stock cumulatif (stock=1 mais pack=3)', cell_style), Paragraph('Verifier stock >= quantite necessaire avant ajout', cell_style)],
    [Paragraph('#22', cell_center), Paragraph('Regions hardcoded dans cart-drawer vs villes dynamiques - incoherence possible', cell_style), Paragraph('Deriver les regions des zones de livraison', cell_style)],
    [Paragraph('#23', cell_center), Paragraph('Pas de validation du format email dans les formulaires de facturation', cell_style), Paragraph('Ajouter regex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/', cell_style)],
    [Paragraph('#24', cell_center), Paragraph('Prix stockes en Int - pas de support decimal pour les millimes', cell_style), Paragraph('Considerer le type Decimal ou stocker en millimes', cell_style)],
    [Paragraph('#25', cell_center), Paragraph('Order.items et AbandonedCart.items stockes en String JSON sans validation', cell_style), Paragraph('Utiliser le type Json de Prisma pour validation et requetes JSONB', cell_style)],
]
t = Table(bug_medium, colWidths=[avail_w*0.06, avail_w*0.47, avail_w*0.47], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), YELLOW_MED),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ('TOPPADDING', (0, 0), (-1, -1), 5),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ('LEFTPADDING', (0, 0), (-1, -1), 5),
    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
] + [('BACKGROUND', (0, i), (-1, i), colors.white if i % 2 == 1 else BG_SURFACE) for i in range(1, len(bug_medium))]))
story.append(t)

story.append(PageBreak())

# === SECTION 3: PRIORITIES ===
story.append(Paragraph('<b>3. Plan d\'Action Prioritaire</b>', h1_style))
story.append(Paragraph('Voici l\'ordre recommande de correction base sur l\'impact et l\'urgence de chaque probleme. Les elements P0 doivent etre corriges immediatement car ils representent des risques financiers ou de securite actifs.', body_style))

story.append(Paragraph('<b>3.1 P0 - Correction Immediate (Cette semaine)</b>', h2_style))

p0_data = [
    [Paragraph('<b>#</b>', header_cell), Paragraph('<b>Probleme</b>', header_cell), Paragraph('<b>Type</b>', header_cell), Paragraph('<b>Effort</b>', header_cell)],
    [Paragraph('1', cell_center), Paragraph('Ajouter auth sur GET /api/orders (fuite PII active)', cell_style), Paragraph('Securite C-1', cell_center), Paragraph('1h', cell_center)],
    [Paragraph('2', cell_center), Paragraph('Verification serveur des prix dans la creation de commandes', cell_style), Paragraph('Securite C-2/C-3', cell_center), Paragraph('3h', cell_center)],
    [Paragraph('3', cell_center), Paragraph('Corriger l\'auth reels (pattern !adminSecret || token !== adminSecret)', cell_style), Paragraph('Securite H-3', cell_center), Paragraph('15min', cell_center)],
    [Paragraph('4', cell_center), Paragraph('Supprimer le bypass dev du middleware', cell_style), Paragraph('Securite H-4', cell_center), Paragraph('15min', cell_center)],
    [Paragraph('5', cell_center), Paragraph('Ajouter Error Boundaries autour des composants dynamiques', cell_style), Paragraph('Bug #4', cell_center), Paragraph('2h', cell_center)],
    [Paragraph('6', cell_center), Paragraph('Fix setState-during-render dans ProductModal', cell_style), Paragraph('Bug #2', cell_center), Paragraph('1h', cell_center)],
    [Paragraph('7', cell_center), Paragraph('Inverser l\'ordre du merge initStock (donnees fraiches gagnent)', cell_style), Paragraph('Bug #1/#6', cell_center), Paragraph('15min', cell_center)],
]
t = Table(p0_data, colWidths=[avail_w*0.06, avail_w*0.52, avail_w*0.25, avail_w*0.17], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), RED_CRITICAL),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ('TOPPADDING', (0, 0), (-1, -1), 5),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ('LEFTPADDING', (0, 0), (-1, -1), 5),
    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
] + [('BACKGROUND', (0, i), (-1, i), colors.white if i % 2 == 1 else BG_SURFACE) for i in range(1, len(p0_data))]))
story.append(t)
story.append(Spacer(1, 12))

story.append(Paragraph('<b>3.2 P1 - Cette Semaine</b>', h2_style))
p1_items = [
    ('8', 'Ajouter rate limiting (chat API en priorite)', 'Securite H-1', '2h'),
    ('9', 'Limiter le tableau messages du chat a 15 entrees', 'Securite M-5', '15min'),
    ('10', 'Ajouter Content-Security-Policy header', 'Securite H-5', '1h'),
    ('11', 'Ajouter Navbar aux pages categories et produits', 'Bug #12', '1h'),
    ('12', 'Unifier les formulaires de facturation (BillingForm partage)', 'Bug #9', '4h'),
    ('13', 'Ajouter customerEmail au schema Order', 'Bug #11', '30min'),
    ('14', 'Valider le stock serveur lors de la creation de commande', 'Securite M-1 / Bug #1', '3h'),
    ('15', 'Corriger breadcrumb produit avec getCategorySEOById', 'Bug #15', '30min'),
    ('16', 'Ajouter validation email dans formulaires', 'Bug #23', '30min'),
]
p1_data = [[Paragraph('<b>#</b>', header_cell), Paragraph('<b>Probleme</b>', header_cell), Paragraph('<b>Type</b>', header_cell), Paragraph('<b>Effort</b>', header_cell)]]
for i, (num, prob, typ, eff) in enumerate(p1_items):
    p1_data.append([Paragraph(num, cell_center), Paragraph(prob, cell_style), Paragraph(typ, cell_center), Paragraph(eff, cell_center)])
t = Table(p1_data, colWidths=[avail_w*0.06, avail_w*0.52, avail_w*0.25, avail_w*0.17], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), ORANGE_HIGH),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ('TOPPADDING', (0, 0), (-1, -1), 5),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ('LEFTPADDING', (0, 0), (-1, -1), 5),
    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
] + [('BACKGROUND', (0, i), (-1, i), colors.white if i % 2 == 1 else BG_SURFACE) for i in range(1, len(p1_data))]))
story.append(t)

story.append(PageBreak())

# P2
story.append(Paragraph('<b>3.3 P2 - Ce Mois</b>', h2_style))
p2_items = [
    ('17', 'Deplacer token admin vers cookie httpOnly', 'Securite M-2', '2h'),
    ('18', 'Whitelister domaines Cloudinary fetch proxy', 'Securite M-3', '1h'),
    ('19', 'Corriger hydration i18n avec cookie-based locale', 'Bug #3', '3h'),
    ('20', 'Corriger les strings hardcoded en francais (page produit)', 'Bug #16', '2h'),
    ('21', 'Remplacer ?lang= par cookies pour la locale', 'Bug #17', '2h'),
    ('22', 'Ajouter i18n aux pages privacy/terms', 'Bug #33', '1h'),
    ('23', 'Creer endpoint leger pour produits avec videos', 'Bug #19', '1h'),
    ('24', 'Corriger pack stock cumulatif', 'Bug #20', '30min'),
    ('25', 'Deplacer items vers type Json dans Prisma', 'Bug #25', '2h'),
    ('26', 'Corriger les low-stock indicator (+3 confusionnant)', 'Bug #26', '15min'),
]
p2_data = [[Paragraph('<b>#</b>', header_cell), Paragraph('<b>Probleme</b>', header_cell), Paragraph('<b>Type</b>', header_cell), Paragraph('<b>Effort</b>', header_cell)]]
for i, (num, prob, typ, eff) in enumerate(p2_items):
    p2_data.append([Paragraph(num, cell_center), Paragraph(prob, cell_style), Paragraph(typ, cell_center), Paragraph(eff, cell_center)])
t = Table(p2_data, colWidths=[avail_w*0.06, avail_w*0.52, avail_w*0.25, avail_w*0.17], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), GREEN_LOW),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'TOP'),
    ('TOPPADDING', (0, 0), (-1, -1), 5),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ('LEFTPADDING', (0, 0), (-1, -1), 5),
    ('RIGHTPADDING', (0, 0), (-1, -1), 5),
] + [('BACKGROUND', (0, i), (-1, i), colors.white if i % 2 == 1 else BG_SURFACE) for i in range(1, len(p2_data))]))
story.append(t)
story.append(Spacer(1, 18))

# Effort summary
story.append(Paragraph('<b>3.4 Resume de l\'Effort Total Estime</b>', h2_style))
effort_data = [
    [Paragraph('<b>Priorite</b>', header_cell), Paragraph('<b>Nombre de Taches</b>', header_cell), Paragraph('<b>Effort Estime</b>', header_cell), Paragraph('<b>Impact</b>', header_cell)],
    [Paragraph('P0 - Immediate', cell_style), Paragraph('7', cell_center), Paragraph('~8 heures', cell_center), Paragraph('Securite active + stabilite critique', cell_style)],
    [Paragraph('P1 - Cette semaine', cell_style), Paragraph('9', cell_center), Paragraph('~13 heures', cell_center), Paragraph('Protection + UX majeure', cell_style)],
    [Paragraph('P2 - Ce mois', cell_style), Paragraph('10', cell_center), Paragraph('~15 heures', cell_center), Paragraph('Qualite + performance', cell_style)],
    [Paragraph('<b>Total</b>', cell_style), Paragraph('<b>26</b>', cell_center), Paragraph('<b>~36 heures</b>', cell_center), Paragraph('', cell_style)],
]
t = Table(effort_data, colWidths=[avail_w*0.25, avail_w*0.20, avail_w*0.22, avail_w*0.33], hAlign='CENTER')
t.setStyle(TableStyle([
    ('BACKGROUND', (0, 0), (-1, 0), ACCENT),
    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
    ('BACKGROUND', (0, 1), (-1, 1), colors.white),
    ('BACKGROUND', (0, 2), (-1, 2), BG_SURFACE),
    ('BACKGROUND', (0, 3), (-1, 3), colors.white),
    ('BACKGROUND', (0, 4), (-1, 4), BG_SURFACE),
    ('GRID', (0, 0), (-1, -1), 0.5, TEXT_MUTED),
    ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ('TOPPADDING', (0, 0), (-1, -1), 6),
    ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ('LEFTPADDING', (0, 0), (-1, -1), 6),
    ('RIGHTPADDING', (0, 0), (-1, -1), 6),
]))
story.append(t)

# Build
doc.build(story)
print(f"PDF generated: {output_path}")
print(f"File size: {os.path.getsize(output_path) / 1024:.1f} KB")
