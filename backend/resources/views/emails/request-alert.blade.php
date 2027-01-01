@component('mail::message')
# Bonjour,

{{ $line }}

@component('mail::button', ['url' => $link])
Ouvrir mon espace
@endcomponent

Ne répondez pas à cet e-mail : la réponse se donne dans l'espace.
@endcomponent
