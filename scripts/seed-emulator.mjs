// Crea config/access a l'emulador de Firestore amb els comptes del mode demo.
// "Bearer owner" és l'accés d'administrador que només existeix a l'emulador.
const url =
  'http://127.0.0.1:8085/v1/projects/demo-guayakill/databases/(default)/documents/config/access'

const res = await fetch(url, {
  method: 'PATCH',
  headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
  body: JSON.stringify({
    fields: {
      emails: {
        arrayValue: {
          values: [{ stringValue: 'persona1@demo.test' }, { stringValue: 'persona2@demo.test' }],
        },
      },
    },
  }),
})

if (!res.ok) {
  console.error('No s’ha pogut preparar l’emulador:', res.status, await res.text())
  process.exit(1)
}
console.log('Emulador preparat: accés per a persona1@demo.test i persona2@demo.test')
