<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SecurityAlertMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $name,
        /** Phrase qui dit ce qui a changé. */
        public string $change,
        /** Ce qu'il faut faire si la personne n'est pas à l'origine du changement. */
        public string $advice,
        public string $changedAt,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Votre accès à CP-Coaching a changé');
    }

    public function content(): Content
    {
        return new Content(markdown: 'emails.security-alert');
    }
}
