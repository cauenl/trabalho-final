# Banco de dados

Banco **MySQL / MariaDB** chamado `restaurante` (nome herdado da aula; é o que o
`application.properties` usa).

| Arquivo | O que faz |
|---|---|
| `schema.sql` | Cria o banco e as 8 tabelas (`bairros`, `tipos_imoveis`, `usuarios`, `imoveis`, `fotos_imoveis`, `ofertas`, `contratos`, `favoritos`) |
| `dados-exemplo.sql` | Insere 8 tipos, 13 bairros, 24 imóveis e 72 fotos de exemplo |
| `uploads-exemplo/` | Imagens ilustrativas das 72 fotos (uma pasta por imóvel) |
| `dados-paginacao.sql` | Opcional: clientes, ofertas e contratos para demonstrar a paginação do painel |

## Como usar

Com o MySQL ligado (XAMPP), na raiz do repositório:

```bash
mysql -u root < backend/database/schema.sql
```

```bash
mysql -u root --default-character-set=utf8mb4 restaurante < backend/database/dados-exemplo.sql
```

Para as fotos aparecerem, copie o **conteúdo** de `backend/database/uploads-exemplo/` para a pasta definida em
`app.upload-dir` (padrão: `uploads`, dentro de `backend/`).

O `dados-exemplo.sql` usa ids fixos: rode-o com essas tabelas vazias.

Com `spring.jpa.hibernate.ddl-auto=update` o Hibernate também cria as tabelas sozinho na primeira execução.

## Modelo

```
bairros 1 ────< imoveis >──── 1 tipos_imoveis
                  │
                  ├──< fotos_imoveis
                  ├──< favoritos >──── usuarios
                  └──< ofertas   >──── usuarios (cliente)
                          │
                          └──< contratos >──── usuarios (quem preparou)
```

- `fotos_imoveis.imovel_id` é obrigatório: não existe foto sem imóvel.
- `ofertas.status`: pendente, aceita, em espera, recusada ou cancelada.
- `contratos.status`: aguardando aprovação, aguardando assinatura, assinado ou cancelado.
- `usuarios.tipo` define o perfil: `ADMIN`, `CORRETOR` ou `USER` (cliente). Senha com hash BCrypt.

## Usuários

O `schema.sql` e o `dados-exemplo.sql` **não** trazem usuários. O administrador inicial é criado pelo app na
primeira execução, a partir de `app.admin.email` e `app.admin.senha` (em `application-local.properties`, que não
vai para o Git).
