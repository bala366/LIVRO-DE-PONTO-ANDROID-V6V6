# Livro de Ponto Android V07
Envie o ZIP fechado na raiz de um repositório privado. Crie apenas .github/workflows/main.yml com o conteúdo de main.yml desta pasta. Use Actions > Livro de Ponto Android V07 > Run workflow. Baixe o artefato LivroPonto-Android-V07 e extraia o APK. Sem segredos de assinatura o APK é de teste. Não desinstale o aplicativo nem apague os dados sem antes exportar um backup.
Android 8 ou posterior com WebView atualizado. Uso offline e backup compatível com o desktop V06.

## Assinatura permanente para futuras atualizações
Em um computador com JDK 17 instalado, no PowerShell, fora do repositório, use:
```
keytool -genkeypair -keystore ponto.jks -storetype PKCS12 -alias ponto -keyalg RSA -keysize 3072 -validity 10000
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path .\\ponto.jks).Path)) | Set-Clipboard
```
Crie uma senha forte e guarde o arquivo e a senha em local seguro. Não envie a chave para o repositório. Em Settings > Secrets and variables > Actions > New repository secret, cole o conteúdo da área de transferência em PONTO_KEYSTORE e crie PONTO_PASSWORD com a senha. Limpe a área de transferência. Rode o workflow de novo. Guarde a mesma chave, mantenha o applicationId e aumente versionCode nas próximas versões. Se já instalou o APK de teste, exporte e confira o backup antes de trocar de assinatura.

## Dados
No PC, use Backup. Transfira o JSON com segurança para o tablet. Abra Configurações > Restaurar backup. Confira o total de funcionários e batidas. A importação substitui a base inteira. Recuperar base anterior alterna para a última cópia local anterior à importação. Faça backups externos periódicos e antes de atualizar. Não registre simultaneamente em duas bases se pretende juntar os dados. Não há mesclagem.
Novo cadastro em Funcionários. Selecione o funcionário no painel antes de marcar. Em Registros, use Completar dia para uma saída esquecida e Editar para corrigir o horário. Em Relatórios, escolha Imprimir / Salvar PDF e selecione Salvar como PDF no Android. A jornada segue o cálculo do desktop, com um intervalo de almoço no mesmo dia. O horário usa o relógio do aparelho. Controle interno sem certificação de ponto eletrônico.
