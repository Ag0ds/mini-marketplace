<script lang="ts">
  import { api } from '$lib/api'
  import { onMount } from 'svelte'
  let items: any[] = []
  async function load(){ items = await api('/me/bookings') }
  onMount(load)
</script>

<div class="max-w-4xl mx-auto p-4 space-y-3">
  <h1 class="text-2xl font-bold">Minhas reservas</h1>
  {#each items as b}
    <div class="card flex items-center justify-between">
      <div>
        <div class="font-semibold">{b.service?.name} — {b.variation?.name}</div>
        <div class="text-sm text-gray-600">{new Date(b.startAt).toLocaleString()} → {new Date(b.endAt).toLocaleString()}</div>
      </div>
      {#if b.status === 'CONFIRMED'}
        <form on:submit|preventDefault={async()=>{ await api(`/bookings/${b.id}/cancel`, { method:'POST' }); await load() }}>
          <button class="btn">Cancelar</button>
        </form>
      {/if}
    </div>
  {/each}
</div>
