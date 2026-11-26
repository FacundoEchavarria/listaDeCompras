# Identidad de GitHub

La cuenta propietaria de este repositorio es **FacundoEchavarria**. Antes de subir commits, verificá que `gh api user --jq .login` devuelva `FacundoEchavarria`. Si devuelve otra cuenta, consultá al propietario antes de subir cambios.

Usá `FacundoEchavarria` como autor y committer, con el correo `130412351+FacundoEchavarria@users.noreply.github.com`. Verificá ambos con `git var GIT_AUTHOR_IDENT` y `git var GIT_COMMITTER_IDENT` antes de crear un commit.
