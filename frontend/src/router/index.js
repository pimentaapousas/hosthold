import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'painel',
    component: () => import('../views/PainelView.vue'),
    meta: { titulo: 'Painel' },
  },
  {
    path: '/casas',
    name: 'casas',
    component: () => import('../views/CasasView.vue'),
    meta: { titulo: 'Casas' },
  },
  {
    path: '/casas/:id',
    name: 'casa-detalhe',
    component: () => import('../views/CasaDetalheView.vue'),
    meta: { titulo: 'Detalhe da casa' },
  },
  {
    path: '/responsaveis',
    name: 'responsaveis',
    component: () => import('../views/ResponsaveisView.vue'),
    meta: { titulo: 'Responsáveis' },
  },
  {
    path: '/itens',
    name: 'itens',
    component: () => import('../views/ItensView.vue'),
    meta: { titulo: 'Itens' },
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  document.title = `${to.meta.titulo ?? 'HostHold'} · Gestão de inventário`
})

export default router
