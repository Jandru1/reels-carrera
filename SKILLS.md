# Skills instaladas para el proyecto "Modo Carrera"

Lista de skills de terceros instaladas en `~/.claude/skills/` y usadas en este proyecto. **NO se copian al repositorio** (son externas).

| Skill | Fuente / Enlace | Para qué la usamos |
|-------|-----------------|-------------------|
| **animation-principles** | https://github.com/vercel-labs/skills (subcarpeta `skills/animation-principles`) | Principios de animación: timing, easing, spacing, peso, ritmo. Usada para la carrera y el chute en la prueba B1 (animación por código). |
| **sw-story-structure** | https://github.com/jtydhr88/screenwriting-skills (subcarpeta `plugins/screenwriting/skills/sw-story-structure`) | Estructura de historia por episodios: beat sheets, actos, puntos de giro. Usada para diseñar la arcada de la temporada y cada Reel. |
| **sw-scene-craft** | https://github.com/jtydhr88/screenwriting-skills (subcarpeta `plugins/screenwriting/skills/sw-scene-craft`) | Escenas con cámara y acción: value turns, beats, text/subtext, pacing, props, suspense. Usada para escribir cada plano de los Reels. |
| **sw-character-conflict** | https://github.com/jtydhr88/screenwriting-skills (subcarpeta `plugins/screenwriting/skills/sw-character-conflict`) | Conflicto entre personajes: deseo vs mentira, orchestración, unidad de opuestos, antagonista fuerte. Usada para tú vs hermano, ojeadores, padres, rivales. |
| **viral-short-form** | https://github.com/vyralcontent/content-skills (subcarpeta `skills/viral-short-form`) | Ganchos y retención: hooks probados, estructura hook-escalation-payoff-CTA, adaptación a Reels/TikTok/Shorts. Usada para que cada Reel retenga y termine en decisión A/B. |
| **banana3-25d-parallax** | https://github.com/maobao-ai/banana3-25d-parallax | Pipeline 2.5D parallax: de una imagen plana a capas RGBA nativas + 60 fps. Usada en Fase 2 (capas 2.5D de la escena de ojeadores). |
| **cartoon-3d-short** | https://github.com/iart-ai/motion-skills (subcarpeta `skills/cartoon-3d-short`) | Estilo "2D characters in a colourful 3D world": contorno tinta, mundo 3D pintado, three.js + Remotion. Base de la prueba C, simFinal y motion comic. |
| **find-skills** | https://github.com/vercel-labs/skills (subcarpeta `skills/find-skills`) | Descubrir e instalar otras skills del ecosistema. |
| **gemini-api-cli** | https://github.com/google-gemini/gemini-api-cli | CLI para Gemini API: análisis de vídeo/imagen, generación de imágenes, TTS, Deep Research. Usada para revisar todos los renders y generar imágenes de referencia. |
| **motion-art-direction** | https://github.com/iart-ai/motion-skills (subcarpeta `skills/motion-art-direction`) | Dirección de motion: tono, pacing, jerarquía de movimiento, coherencia entre planos. Usada para definir el estilo visual de los Reels. |
| **remotion-video** | https://github.com/vercel-labs/skills (subcarpeta `skills/remotion-video`) | Remotion programático: composiciones React, render CLI, sync audio, plantillas. Motor de montaje de todos los vídeos del proyecto. |
| **director** | Este repositorio (`.claude/skills/director/SKILL.md`) | Revisar vídeos, proponer cambios y ejecutarlos tras el OK del usuario. |

---

## Cómo se instalaron

Todas se instalaron globalmente para el usuario (en `~/.claude/skills/`), **no dentro del repo**:

```bash
# find-skills (para descubrir las demás)
npx skills add vercel-labs/skills@find-skills

# motion-skills (cartoon-3d-short, motion-art-direction)
git clone --depth 1 https://github.com/iart-ai/motion-skills /tmp/motion-skills
cp -R /tmp/motion-skills/skills/* ~/.claude/skills/

# animation-principles, remotion-video (desde vercel-labs/skills)
# gemini-api-cli (instalador oficial)
curl -fsSL https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.sh | bash
gemini-api auth login --api-key <tu-clave>
```

## Skills desactivadas (en `~/.claude/skills_desactivadas/`)

`animated-infographic`, `chart-animation`, `explainer-video`, `gsap-core`, `gsap-frameworks`, `gsap-performance`, `gsap-plugins`, `gsap-react`, `gsap-scrolltrigger`, `gsap-timeline`, `gsap-utils`, `javascript-animation`, `lower-thirds`, `repo-launch-video`, `talking-head-b-roll`.

No se usan en este proyecto; están disponibles si se necesitan en el futuro.