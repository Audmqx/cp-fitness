@component('mail::message')
# Bienvenue {{ $clientName }} !

**{{ $coachName }}** vous a créé un espace athlète pour suivre votre programme d'entraînement,
enregistrer vos séances et suivre votre progression — même hors-ligne en salle.

@component('mail::button', ['url' => $inviteLink])
Activer mon compte
@endcomponent

Ce lien vous permet de définir votre mot de passe et d'accéder à votre programme. Il est valable {{ $validDays }} jours
et ne sert qu'une fois : passé ce délai, demandez un nouveau lien à votre coach.

Si vous n'attendiez pas cet email, vous pouvez l'ignorer sans risque.

Merci,<br>
{{ $coachName }}
@endcomponent
