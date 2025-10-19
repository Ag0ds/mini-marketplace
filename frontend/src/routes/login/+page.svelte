<script lang="ts">
  import { api } from '$lib/api'
  import { login } from '$lib/stores/auth'
  let email = 'cli@demo.com'
  let password = '123456'
  let error = ''
  async function submit() {
    error = ''
    try {
      const res = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
      login(res.token)
      window.location.href = '/'
    } catch (e:any) { error = e.message }
  }
</script>

<div class="max-w-md mx-auto p-6">
  <h1 class="text-2xl font-bold mb-4">Entrar</h1>
  {#if error}<p class="text-red-600 mb-2">{error}</p>{/if}
  <div class="space-y-3">
    <input class="input" placeholder="Email" bind:value={email} />
    <input class="input" placeholder="Senha" type="password" bind:value={password} />
    <button class="btn btn-primary w-full" on:click={submit}>Entrar</button>
  </div>
</div>
