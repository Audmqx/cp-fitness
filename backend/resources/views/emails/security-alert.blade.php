@component('mail::message')
# Bonjour {{ $name }},

{{ $change }} C'était le {{ $changedAt }} (heure de Paris).

Si c'est bien vous, vous n'avez rien à faire.

**Si ce n'est pas vous :** {{ $advice }}
@endcomponent
