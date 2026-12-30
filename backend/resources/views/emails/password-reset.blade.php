@component('mail::message')
# Bonjour {{ $name }},

Vous avez demandé à changer le mot de passe de votre {{ $space }}.

@component('mail::button', ['url' => $resetLink])
Choisir un nouveau mot de passe
@endcomponent

Ce lien est valable {{ $expiresInMinutes }} minutes et ne sert qu'une fois.

Si vous n'avez rien demandé, ignorez cet e-mail : votre mot de passe ne change pas.
@endcomponent
