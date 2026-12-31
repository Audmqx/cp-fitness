<?php

namespace Tests\Feature;

use App\Mail\ClientInviteMail;
use App\Mail\PasswordResetMail;
use App\Mail\SecurityAlertMail;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class MailSenderTest extends TestCase
{
    public function test_every_email_is_sent_and_signed_as_cp_coaching(): void
    {
        $mails = [
            new ClientInviteMail('Client Test', 'Coach Test', 'https://example.com/invitation/abc'),
            new PasswordResetMail('Client Test', 'espace client', 'https://example.com/nouveau-mot-de-passe/abc', 60),
            new SecurityAlertMail('Client Test', 'Votre mot de passe a changé.', 'Contactez votre coach.', '31/12/2026 à 14:00'),
        ];

        foreach ($mails as $mail) {
            $sent = Mail::to('client@example.com')->send($mail)->getOriginalMessage();

            $this->assertSame('CP-Coaching', $sent->getFrom()[0]->getName());
            $this->assertStringContainsString('© '.date('Y').' CP-Coaching. Tous droits réservés.', $sent->getHtmlBody());
            $this->assertStringNotContainsString('Charles Pennone Coaching', $sent->getHtmlBody());
        }
    }
}
