# Projeto-Ver-o

Abra o `index.html` da raiz: ele leva direto para a tela de Login.

## Como as pastas estão organizadas

```
Projeto-Ver-o/
├── index.html              ← atalho para a tela de Login
├── Telas/                  ← uma pasta por tela do sistema
│   ├── Login/
│   ├── Inicio/
│   ├── Conversas/
│   ├── Contatos/
│   └── Configuracoes/
└── Compartilhado/          ← o que mais de uma tela usa
    ├── Estilos/            ← CSS comum (layout, perfil do contato)
    ├── Scripts/            ← JS comum (util.js, menu, tema, contatos, etiquetas…)
    └── Dados-exemplo/      ← dados falsos para testar as telas
```

Toda tela segue o mesmo padrão:

| Arquivo            | Para que serve                                   |
|--------------------|--------------------------------------------------|
| `index.html`       | a estrutura da tela                              |
| `styles.css`       | o visual só desta tela                           |
| `script.js`        | o funcionamento só desta tela                    |
| `dados-exemplo.js` | dados de teste só desta tela (quando houver)     |

### Criando uma tela nova

1. Copie uma pasta de `Telas/` (por exemplo `Contatos`) e renomeie.
2. Os arquivos comuns são ligados com `../../Compartilhado/...`
   (duas pastas acima: sai da tela e sai de `Telas`).
3. Links para outras telas usam `../NomeDaTela/index.html`.
