# Análisis de Skills para Guiones de Reels Narrativos

**Fecha:** 2026-12-23  
**Proyecto:** Modo Carrera — Reels verticales 1080x1920, serie episódica con decisiones A/B

---

## Filtro aplicado
- ✅ ≥ 100 estrellas en GitHub
- ✅ Actualizado ≤ 6 meses (desde junio 2026)
- ❌ Excluido: solape con `vyralcontent/content-skills@viral-short-form` (465★, jun 2026)

---

## Resultados (solo 2 repos pasan el filtro)

| # | Repo | ⭐ | Última act. | Licencia | Qué hace | ¿Scripts? | Solape viral-short-form |
|---|------|---|-------------|----------|----------|-----------|------------------------|
| 1 | **jtydhr88/screenwriting-skills** | 2.406 | Nov 2026 | MIT | Suite pro: estructura historia (sw-story-structure 1.2K), craft escenas (sw-scene-craft 1.1K), diálogo, conflicto personajes, adaptación formato | Sí — prompts + plantillas ejecutables | No (guion pro, no hooks virales) |
| 2 | **rediumvex/ai-video-generator-claude** | 551 | Ago 2026 | MIT | Prompts para Seedance 2.0 (Higgsfield): viral hooks, faceless, lujo, SaaS, avatares, podcasts visuales | Sí — prompts optimizados vídeo IA | Parcial: `seedance-viral-hook` (hooks), pero para **prompts vídeo IA**, no escritura guion retenido |

---

## Qué NO pasa el filtro

| Repo | Motivo |
|------|--------|
| `vyralcontent/content-skills` | **Referencia de solape** — tiene `viral-short-form`, `viral-hooks`, `viral-tiktok-content` |
| `ethanxwang/tvc-director` (389★) | Push abr 2026 (>6 meses) |
| `jwynia/agent-skills` (212★) | Push feb 2026 (>6 meses) — tenía `interactive-fiction` |
| `jakerains/agentskills` (1★) | <100 estrellas |
| `adamperlis/video-skills` (49★) | <100 estrellas |
| `snowfrost/skill-movie` (18★) | <100 estrellas |

---

## Recomendación (máx 2)

### 1. `jtydhr88/screenwriting-skills` — **Imprescindible**
Instala estos tres skills (cubren puntos 1 y 3 de tu pedido):

```bash
npx skills add jtydhr88/screenwriting-skills@sw-story-structure -g -y
npx skills add jtydhr88/screenwriting-skills@sw-scene-craft -g -y
npx skills add jtydhr88/screenwriting-skills@sw-character-conflict -g -y
```

- **sw-story-structure**: Estructura episódica, giros, cliffhangers, actos
- **sw-scene-craft**: Conversión guion → lista de escenas/plano con cámara y acción
- **sw-character-conflict**: Personajes con objetivos opuestos, tensión dramática

> Ideales para tu serie con BIBLIA.md: protagonista "tú" (16 años), hermano (21, Real Madrid), decisiones A/B.

### 2. `rediumvex/ai-video-generator-claude@seedance-viral-hook` — **Solo referencia**
```bash
npx skills add rediumvex/ai-video-generator-claude@seedance-viral-hook -g -y
```

- Cubre **punto 2** (ganchos/retención primeros 3 seg)
- **OJO**: Genera prompts para **vídeo IA (Seedance)**, NO para tu pipeline 3D (Remotion + three.js + muñeco V4)
- Úsalo solo para estudiar patrones de hook viral, no para producción

---

## Huecos sin skill (implementar a medida)

| Punto | Qué falta | Solución en tu proyecto |
|-------|-----------|------------------------|
| 3. Storyboard → planos | No hay skill que pase filtro | Tu pipeline Remotion ya hace: guion TSX → composición 3D con cámaras |
| 4. Votación A/B interactiva | No hay skill que pase filtro | Implementar: `estado.json` + regla de empate + integración Telegram (fase 6 hoja de ruta) |

---

## Skills instalados actualmente en el proyecto (SKILLS.md)

- animation-principles
- banana3-25d-parallax
- cartoon-3d-short
- find-skills
- gemini-api-cli
- motion-art-direction
- remotion-video