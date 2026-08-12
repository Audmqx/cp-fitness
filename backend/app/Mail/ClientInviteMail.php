<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ClientInviteMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $clientName,
        public string $coachName,
        public string $inviteLink,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "{$this->coachName} vous invite à activer votre espace athlète",
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'emails.client-invite',
            with: [
                'clientName' => $this->clientName,
                'coachName' => $this->coachName,
                'inviteLink' => $this->inviteLink,
            ],
        );
    }
}
