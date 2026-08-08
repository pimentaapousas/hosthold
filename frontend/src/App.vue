<script setup>
import { useInventario } from './stores/inventario'

const { casas, responsaveis, itens } = useInventario()
</script>

<template>
  <div class="app">
    <aside class="menu-lateral">
      <div class="marca">
        <div class="marca-icone">◈</div>
        <div>
          <div class="marca-nome">HostHold</div>
          <div class="marca-sub">Inventário de casas</div>
        </div>
      </div>

      <nav class="nav">
        <div class="nav-titulo">Gestão</div>
        <RouterLink to="/" class="nav-item">
          <span class="nav-icone">▤</span> Painel
        </RouterLink>
        <RouterLink to="/casas" class="nav-item">
          <span class="nav-icone">⌂</span> Casas
          <span class="nav-contador">{{ casas.length }}</span>
        </RouterLink>
        <RouterLink to="/responsaveis" class="nav-item">
          <span class="nav-icone">☺</span> Responsáveis
          <span class="nav-contador">{{ responsaveis.length }}</span>
        </RouterLink>
        <RouterLink to="/itens" class="nav-item">
          <span class="nav-icone">▦</span> Itens
          <span class="nav-contador">{{ itens.length }}</span>
        </RouterLink>
      </nav>

      <div class="menu-rodape">
        MVP · dados salvos neste navegador.<br />
        Leitura RFID entra na próxima fase.
      </div>
    </aside>

    <main class="conteudo">
      <RouterView />
    </main>
  </div>
</template>
