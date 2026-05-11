# SpidercarpAwards

<img width="1919" height="944" alt="image" src="https://github.com/user-attachments/assets/2b9441dc-0472-4981-b59b-56bc6c1a4529" />

🕷️ Una aplicación de premios con temática de River Plate para la comunidad de Spidercarp.

## Características

- 🎭 43 categorías de premios
- 🎲 Candidatos aleatorios para crear suspenso
- ✨ Animaciones GSAP para revelar finalistas y ganadores
- 🎉 Confeti con colores de River Plate
- 🔊 Efectos de sonido (síntesis Web Audio API)
- 📱 Diseño responsivo
- 💾 Progreso guardado en localStorage

## Tecnologías

- HTML5 / CSS3 / JavaScript (ES6 Modules)
- [GSAP](https://greensock.com/gsap/) - Animaciones
- [Canvas Confetti](https://github.com/catdad/canvas-confetti) - Efectos de confeti
- Web Audio API - Sonidos sintéticos

## Uso

```bash
npx serve -l 3000
```

Luego abre `http://localhost:3000`

## Controles

- **◀ / ▶** - Navegar entre categorías
- **Revelar Finalistas** - Muestra los 3 finalistas
- **Revelar Ganador** - Muestra al campeón con corona
- **Siguiente Terna** - Avanza a la siguiente categoría

## Debug (Consola)

```javascript
spiderAwards.resetProgress(); // Reiniciar desde el principio
spiderAwards.goToCategory(5); // Ir a categoría específica
```

---

🔴⚪ _Dale Campeón!_
