# Home e navegação

A rota /home é protegida e usa PortalLayout com activeSection home e HomeGreeting, sem PageHeader. O nome vem de AuthContext/profile.name; sem sessão, componentes isolados mostram saudação neutra. Não há currentUser ou gestor demonstrativo.

HomePage consulta loadHomeFromSession com a rede autenticada. Sem rede, não inventa campanhas; estados de loading, vazio e erro com nova tentativa são preservados. A barra usa emitidos confirmados mais reservas sobre o limite. Filtros e chips seguem o padrão do portal.

Referências: [roteamento](ROUTING.md), [estado](PROJECT_STATE.md), [HomePage](../src/pages/HomePage.tsx), [serviços](../src/services/campaigns.ts) e [testes](../src/pages/HomePage.test.tsx). A spec histórica da Home foi arquivada; integração e roteamento posteriores são o estado vigente.
