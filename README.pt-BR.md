# quality-engineering-architecture-lab

[![CI](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/ci.yml)
[![Performance](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/performance.yml/badge.svg)](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/performance.yml)
[![CodeQL](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/codeql.yml/badge.svg)](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/codeql.yml)
[![SonarCloud](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/sonarcloud.yml/badge.svg)](https://github.com/FerGabSouza/quality-engineering-architecture-lab/actions/workflows/sonarcloud.yml)
[![Quality Gate](https://sonarcloud.io/api/project_badges/measure?project=FerGabSouza_quality-engineering-architecture-lab&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=FerGabSouza_quality-engineering-architecture-lab)

*English: [README.md](README.md)*

Um laboratório funcional de arquiteturas de teste para um sistema realista: uma API de pedidos com PostgreSQL, MongoDB, RabbitMQ e um provedor de pagamento externo, além de uma loja web. Todas as suítes rodam contra uma stack local de `docker compose`, e o dashboard publicado no GitHub Pages é gerado apenas a partir dos resultados dessas execuções.

**Dashboard:** https://fergabsouza.github.io/quality-engineering-architecture-lab/ (publicado pela CI a partir da `main`)

## O que o projeto demonstra

- **Desenho de testes orientado a risco**: totais em valores-limite, venda acima do estoque sob concorrência, timeout de pagamento, eventos perdidos ou duplicados, quebra de contrato ([estratégia de testes](docs/test-strategy/test-strategy.md)).
- **Uma ferramenta por responsabilidade**: REST Assured, Karate e Playwright API cobrem ângulos diferentes da API; Playwright, Selenium Grid e Robot Framework cobrem preocupações diferentes da interface ([ADR 0003](docs/adr/0003-one-tool-per-job.md)).
- **Contratos com fonte única de verdade**: o OpenAPI gera os JSON Schemas; o Pact é gerado a partir do cliente de produção ([ADR 0005](docs/adr/0005-openapi-as-contract-source-of-truth.md)).
- **Testes de resiliência que encontraram um defeito real**: a suíte de caos mostrou que a API nunca reconectava ao RabbitMQ após o broker reiniciar; o defeito foi corrigido e o teste ficou como regressão.
- **Quality gates de performance**: thresholds do k6 em todo PR relevante; JMeter e Locust modelam a mesma jornada ([ADR 0007](docs/adr/0007-performance-quality-gates.md)).
- **NFC**: codec NDEF e layout de tag Type 2 validados contra uma implementação independente, com separação rígida entre testes simulados e de hardware ([ADR 0011](docs/adr/0011-nfc-simulation-and-hardware-boundary.md)).
- **CI pensada para os minutos gratuitos**: reusable workflows, matrizes, cache, execução seletiva por caminho, CodeQL, SonarCloud e Dependabot ([ADR 0008](docs/adr/0008-ci-cost-and-selective-execution.md)).

## Arquitetura

```mermaid
flowchart LR
  SF[storefront] --> API[shop-api]
  API --> PG[(PostgreSQL)]
  API --> PAY[payment-gateway<br/>WireMock]
  API --> MQ{{RabbitMQ}} --> W[worker] --> MG[(MongoDB)]
  subgraph perfil demo-apps
    TI[The Internet]
    RB[Restful Booker]
  end
  subgraph perfil grid
    SC[Selenium Chrome]
    SFX[Selenium Firefox]
  end
```

Mais diagramas (sequência do checkout, arquitetura de testes, CI) em [docs/architecture/overview.md](docs/architecture/overview.md) e [docs/test-strategy/ci-pipeline.md](docs/test-strategy/ci-pipeline.md). A documentação técnica detalhada e os ADRs estão em inglês.

## Stack

| Área | Ferramentas | Pasta |
|---|---|---|
| Sistema sob teste | TypeScript, Fastify, PostgreSQL, MongoDB, RabbitMQ, WireMock | `apps/`, `infrastructure/` |
| Unidade / componente | Vitest, MSW, jsdom, Testing Library | `apps/*/tests` |
| API | REST Assured + Cucumber (Java 21), Karate, Playwright API | `api/` |
| Contratos | OpenAPI 3.1, JSON Schema, Pact (V4) | `contracts/` |
| Web | Playwright (Chromium, Firefox, WebKit, viewport mobile), Selenium Grid + Cucumber, Robot Framework | `web/` |
| Acessibilidade / visual | axe-core, screenshots do Playwright | `web/playwright/tests/` |
| Integração | pytest, psycopg, pymongo, pika | `integration/` |
| Mobile | Appium (Android; opções de iOS preparadas) | `mobile/appium/` |
| NFC | Implementação NDEF/Type 2 em Python, Hypothesis, ndeflib (oráculo), nfcpy (hardware) | `nfc/` |
| Performance | k6, JMeter, Locust | `performance/` |
| Relatórios | Allure, relatórios nativos, dashboard estático | `reports/` |
| CI/CD | GitHub Actions, CodeQL, SonarCloud, Dependabot | `.github/` |

## Pré-requisitos

- Docker 24+ com Compose v2
- Node.js 22, Java 21 + Maven 3.9, Python 3.13
- Cerca de 6 GB de RAM livres para a stack completa com Selenium Grid
- Opcional: JMeter 5.6 (`JMETER_HOME`), Android SDK + Appium 3, leitor NFC USB

## Início rápido

```bash
make vault                      # gera as credenciais em um cofre local e grava o .env (ou preencha o .env.example à mão)
make setup                      # npm ci, venvs Python, compilação Maven, Chromium do Playwright
make up-all                     # SUT + apps de demonstração + Selenium Grid (aguarda health checks)
make all                        # todas as suítes + k6 smoke e depois reports/site/index.html
```

Abra `reports/site/index.html`. `PERF=full make all` adiciona carga, estresse e pico no k6, JMeter e Locust (cerca de 20 minutos).

## Execução por framework

| Comando | O que executa |
|---|---|
| `make unit` | Vitest (API + storefront), NFC e testes unitários do Appium, sem stack |
| `make contracts` | Validação do OpenAPI, drift de schemas, Pact consumidor e depois provedor |
| `mvn -pl api/rest-assured test` | REST Assured + Cucumber (`-Dgroups=smoke`, `-Dcucumber.filter.tags=@smoke`) |
| `mvn -pl api/karate test` | Karate (`-Dkarate.options.tags=@smoke`) |
| `npx playwright test -c api/playwright-api` | Playwright API |
| `make web` / `make web-cross-browser` / `make visual` | Playwright Chromium + axe / Firefox, WebKit, Pixel 7 / visual |
| `make selenium` | Selenium + Cucumber no Grid (Chrome, Firefox) |
| `make robot` | Robot Framework contra o The Internet local |
| `make integration` / `make chaos` | Banco + mensageria / mais testes que param e reiniciam contêineres |
| `make nfc` / `make mobile` | NFC simulado / Appium (testes de dispositivo exigem emulador) |
| `make perf-smoke` … `make perf-soak`, `make jmeter`, `make locust` | Perfis de performance |

## Exemplos de cenários

```gherkin
Scenario Outline: Payment failure "<case>" is reported and nothing is confirmed
  When I order 1 unit of product 6 paying with card "<card>"
  Then the API answers <status> with problem "<problem>"
  Examples: Gateway faults
    | case             | card             | status | problem                     |
    | connection reset | 4000000000000341 | 502    | payment-gateway-unavailable |
    | slow response    | 4000000000000119 | 504    | payment-gateway-timeout     |
```

- 12 pedidos paralelos para as últimas 5 unidades devem gerar exatamente 5 confirmações e 7 respostas `409` (`api/playwright-api/tests/orders.spec.ts`).
- Um pedido feito com o worker parado é auditado quando o worker volta (`integration/tests/test_resilience.py`).
- Uma mensagem malformada é rejeitada e vai para a dead-letter queue (`integration/tests/test_messaging.py`).

Cartões de teste (WireMock): `4111111111111111` aprovado · `…0002` saldo insuficiente · `…0069` expirado · `…0500` erro 500 do gateway · `…0341` conexão resetada · `…0119` atraso de 5 s.

## Dependências mockadas e reais

As suítes de unidade e componente usam fakes em memória e MSW. Todo o resto roda contra contêineres reais de PostgreSQL, MongoDB e RabbitMQ; apenas o provedor de pagamento é simulado (WireMock, sobre HTTP real). Detalhes na [estratégia de testes](docs/test-strategy/test-strategy.md#mocked-versus-real).

## Relatórios

- `reports/site/index.html`: totais, resultados por framework, falhas, performance (p50/p95/p99, throughput, erros), contratos, histórico, evidências e links para os relatórios nativos.
- Relatórios nativos: HTML do Playwright (traces, vídeos e screenshots de falha), Karate, log/report do Robot, export do dashboard web do k6, dashboard HTML do JMeter, HTML do Locust.
- Allure: `ALLURE=1 make all` consolida os resultados Allure de Playwright, JUnit/Cucumber, pytest e Robot.
- No GitHub Actions cada framework tem o próprio workflow, e cada execução publica o artefato `report-<suite>` com o relatório HTML nativo e um relatório Allure em arquivo único. Baixe pela página da execução (Artifacts) ou com `gh run download <run-id> --pattern 'report-*'`. Detalhes em [Pipeline de CI](docs/test-strategy/ci-pipeline.md).

## Segredos

Nenhuma senha, token ou chave de assinatura fica no repositório, nem mesmo um valor padrão local. Localmente elas ficam em um cofre: `make vault` sobe o OpenBao (Vault open source), gera valores aleatórios, pede uma vez as senhas dos apps de demonstração e grava um `.env` ignorado pelo git; `scripts/secrets/vault.sh exec -- <comando>` executa um comando com as credenciais sem gravar nada em disco. Na CI elas vêm apenas dos GitHub Secrets, e os jobs falham logo no início, dizendo qual chave falta, quando alguma não foi cadastrada. O gitleaks varre todo o histórico a cada push. Veja [docs/security/secrets.md](docs/security/secrets.md).

## Agentes e skills

`.claude/skills/` tem uma skill por framework (estrutura, regras, comandos e checklist de revisão) e a skill `lab-review`, que escolhe as skills certas para cada mudança a partir de `scripts/review/changed-areas.sh`. `.claude/agents/` tem um revisor de código, um autor de testes, um investigador de testes instáveis, um mantenedor de pipeline e um analista de performance. Um hook em `.claude/settings.json` impede `git commit` pelo Claude Code enquanto o diff preparado não passar pela revisão. Os checklists são Markdown comum e servem também para revisão feita por pessoas. Ponto de entrada: [CLAUDE.md](CLAUDE.md).

## Limitações conhecidas

- Os sites públicos de demonstração (SauceDemo, Restful Booker e The Internet públicos) são opcionais e não estavam acessíveis no ambiente de construção; são usadas cópias locais em contêiner ([ADR 0002](docs/adr/0002-public-demo-apps-run-locally.md)).
- Os testes de dispositivo do Appium e de hardware NFC não foram executados (sem emulador, aparelho ou leitor). Eles aparecem como ignorados, nunca como aprovados.
- iOS: capabilities preparadas; não houve runner macOS nem build iOS.
- Os pacts são compartilhados como arquivos; não há Pact Broker.
- Os limites de performance são uma linha de base da stack de referência em uma máquina, não afirmações de capacidade. O perfil de estresse não chegou ao ponto de ruptura.
- O SUT não estorna o pagamento se o estoque acabar entre a cobrança e o commit (documentado em [arquitetura](docs/architecture/overview.md)).

## Solução de problemas

| Sintoma | Solução |
|---|---|
| `docker compose up` estoura o tempo | `docker compose ps` e `docker compose logs shop-api`; a API espera as quatro dependências ficarem saudáveis |
| Porta em uso (3000, 5432, 5672, 27017, 4444) | Pare o serviço local ou mude a porta do host no `docker-compose.yml` |
| Testes visuais falham só localmente | Rode `make visual` (contêiner); as baselines não valem fora dele ([ADR 0009](docs/adr/0009-visual-baselines-in-container.md)) |
| Asserções de estoque falham após muitas execuções | `make reset` |
| Selenium não abre a loja | Os nós do Grid acessam a API como `http://shop-api:3000`; ajuste `APP_BASE_URL` |
| Verificação do provedor Pact recebe 403/"CONNECT" | Um proxy HTTP corporativo está interceptando localhost; rode o verificador sem o proxy ou em contêiner na rede do host |
| Build Docker falha com erro de certificado atrás de proxy | `docker build --secret id=extra_ca,src=/caminho/ca.crt ...` (o Dockerfile aceita uma CA extra) |

## Documentação

- [Arquitetura](docs/architecture/overview.md) · [Estratégia de testes](docs/test-strategy/test-strategy.md) · [Pipeline de CI](docs/test-strategy/ci-pipeline.md) · [Mobile e NFC](docs/test-strategy/mobile-and-nfc.md)
- [Architecture Decision Records](docs/adr/README.md)
- [Contribuição](CONTRIBUTING.md) · [Segurança](SECURITY.md) · [Changelog](CHANGELOG.md)

## Licença

[MIT](LICENSE)
