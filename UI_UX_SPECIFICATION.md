# 🎨 Al-Atayeb (الأطيب) UI/UX & Design Specification

## 1. Brand Identity & Visual Concept
**Concept:** "Premium Agricultural Logic" – A blend of deep natural colors (Palm Green) with energetic transactional accents (Brand Orange) on a warm, professional base (Cream/Beige).
**Style:** Modern ERP / Bento-Grid Layout. High-performance, clean, and authoritative.

## 2. Color Palette (Strict Hex Codes)
- **Primary (Background):** `#FFF3EA` (Brand Beige) - Warm and easy on the eyes for long work hours.
- **Secondary (Brand/Action):** `#013F32` (Palm Green) - Used for Sidebars, Headers, and primary buttons.
- **Accent (Emphasis):** `#DD6A29` (Brand Orange) - Used for KPIs, high-priority status, and CTA icons.
- **Status Colors:**
  - Success: `#10B981` (Emerald)
  - Warning/Pending: `#F59E0B` (Amber)
  - Critical/Danger: `#EF4444` (Rose)
  - Neutral/Ghost: `#94A3B8` (Slate)

## 3. Typography
- **Primary Font:** 'Cairo' (Google Fonts).
- **Weights:** 
  - 900 (Black) for Titles/KPIs.
  - 700 (Bold) for Labels/Buttons.
  - 500 (Medium) for Body text.
- **Direction:** RTL (Right-to-Left) - Arabic First.

## 4. Component Design Language
- **Cards (Bento Style):** 
  - Border Radius: `2.5rem` (Extremely rounded for a modern, friendly ERP feel).
  - Background: White (`#FFFFFF`).
  - Shadow: Soft Elevation `0 10px 40px rgba(0,0,0,0.02)`.
  - Border: `1px solid #F1F5F9`.
- **Inputs:** 
  - Background: `#FFF3EA` (Semi-transparent 60%).
  - Border: `2px solid transparent`.
  - Focus State: `border: #DD6A29`.
- **Buttons:** 
  - Primary: Palm Green background with Orange icons.
  - Secondary: White background with Slate borders.
  - Interactive: Hover effects should include `scale: 1.05` and `transition: 0.3s`.

## 5. Dashboard Layout Philosophy
- **Sidebar:** Width `280px`, Dark Background (`#013F32`), White text with 40% opacity for inactive items.
- **Header:** Height `96px`, Floating White background, blurred backdrop filter.
- **Grid:** 12-column system with `32px` gutter (spacing).
- **Navigation:** Icon-based with clear text labels. Each view is a self-contained "Canvas".

## 6. UX Micro-Interactions
- **Transitions:** Smooth "Fade-in & Slide-up" for all new view renders.
- **Feedback:** Success Toasts should appear at the top-center with a subtle bounce.
- **Real-time:** Status badges should have a subtle "Pulse" animation if they are 'Under Review'.
- **Mobile:** Responsive stacking (1 column for mobile, 2 for tablet, 3-4 for desktop).

## 7. Icons & Imagery
- **Library:** Lucide-React (Minimalist line icons).
- **Icon Style:** Stroke width `2px`.
- **Primary Icon Color:** `#DD6A29` (Orange) for active/highlighted elements.
- **Secondary Icon Color:** `#013F32` (Green) for structural elements.

## 8. Specific View Requirements
- **Receiving:** Single-page form, heavy on inputs, organized in clear numbered sections.
- **Preparation:** Card-based list, focus on "Time Spent" and "Order Status" buttons.
- **Analytics:** Minimalist Recharts with Area and Pie charts. High contrast between data points.
- **Chat:** Bubble-style messages, distinct separation between "Internal" and "Order-specific" chats.
