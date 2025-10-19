<script lang="ts">
  import { api } from '$lib/api'
  import { login } from '$lib/stores/auth'
  let name = ''
  let email = ''
  let password = ''
  let role: 'CLIENT'|'PROVIDER' = 'CLIENT'
  let error = ''
  async function submit(){
    error=''
    try{
      const res = await api('/auth/register', { method:'POST', body: JSON.stringify({ name, email, password, role }) })
      login(res.token)
      window.location.href = role==='PROVIDER' ? '/app/prestador' : '/'
    }catch(e:any){ error = e.message }
  }
</script>

<div class="max-w-md mx-auto p-6">
  <h1 class="text-2xl font-bold mb-4">Criar conta</h1>
  {#if error}<p class="text-red-600 mb-2">{error}</p>{/if}
  <div class="space-y-3">
    <input class="input" placeholder="Nome" bind:value={name} />
    <input class="input" placeholder="Email" bind:value={email} />
    <input class="input" placeholder="Senha" type="password" bind:value={password} />
    <select class="input" bind:value={role}>
      <option value="CLIENT">Cliente</option>
      <option value="PROVIDER">Prestador</option>
    </select>
    <button class="btn btn-primary w-full" on:click={submit}>Criar</button>
  </div>
</div>
