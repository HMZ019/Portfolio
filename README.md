# Portfólio de Humberto

Meu site pessoal: quem sou, meus projetos e como falar comigo. Sou Técnico em Mecatrônica, de Manaus (AM), e estou buscando atuar como programador.

## Funcionalidades

- Seções de início, sobre mim, ferramentas, projetos e contato conectadas por uma trilha de circuito PCB que acompanha a rolagem
- Simulador interativo de braço robótico 2D em SVG com cinemática inversa (IK) em tempo real e ciclo demonstrativo
- Editor estilo IDE com abas (`dev.js`, `cinematica.js` com leitura ao vivo e `terminal` interativo)
- Animações de entrada ao rolar com `IntersectionObserver`, spotlight e hovers nos cards de projetos
- Layout para celular e computador, respeitando `prefers-reduced-motion`
- Modo escuro, que segue o sistema e lembra a escolha

## Tecnologias

- HTML5 e SVG
- CSS3 (Grid, Flexbox, variáveis, media queries e `light-dark()`)
- JavaScript puro (`requestAnimationFrame`, `IntersectionObserver`, `localStorage`)
- Fontes IBM Plex Sans e IBM Plex Mono (Google Fonts)

## Como rodar

Abra o arquivo `index.html` no navegador ou sirva a pasta localmente (por exemplo com `python -m http.server 8765`). Não precisa instalar dependências.

## O que aprendi

- Organizar uma página com HTML semântico (`header`, `nav`, `main`, `section`) e acessibilidade (`role="tablist"`, `aria-selected`, `prefers-reduced-motion`)
- Aplicar cinemática inversa planar de 2 elos em JavaScript e SVG (`Math.acos`, `Math.atan2` e interpolação suave)
- Integrar um terminal interativo no navegador sem frameworks
- Criar trilha de progresso e animações de entrada sincronizadas com a rolagem (`IntersectionObserver`)
- Guardar cores em variáveis para criar o modo escuro e usar `localStorage` para lembrar a preferência
- Versionar o projeto com Git
