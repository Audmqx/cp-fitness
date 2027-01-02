<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\Coach;
use App\Models\HealthConsent;
use App\Models\PhotoConsent;
use App\Models\ProgressPhoto;
use App\Services\DailyCleanup;
use App\Services\JpegCleaner;
use App\Services\Photos;
use App\Services\ProgramDefaults;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Photos d'évolution : qui peut les voir, et chaque cas où le fichier doit disparaître du disque. */
class PhotosTest extends TestCase
{
    use RefreshDatabase;

    /** Images unies de 8 × 12 points, avec position GPS, marque, commentaire et octets en trop. */
    private const JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/4QCIRXhpZgAATU0AKgAAAAgAAgEPAAIAAAAMAAAAJoglAAQAAAABAAAAMgAAAABNQVJRVUUtVEVTVAAAAwABAAIAAAACTgAAAAACAAUAAAADAAAAXAAdAAIAAAALAAAAdAAAAAAAAAArAAAAAQAAACoAAAABAAAAAAAAAAEyMDI2OjAxOjAxAAD//gASY29tbWVudGFpcmUtdGVzdP/bAEMAGxIUFxQRGxcWFx4cGyAoQisoJSUoUTo9MEJgVWVkX1VdW2p4mYFqcZBzW12FtYaQnqOrratngLzJuqbHmairpP/bAEMBHB4eKCMoTisrTqRuXW6kpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpP/AABEIAAwACAMBIgACEQEDEQH/xAAWAAEBAQAAAAAAAAAAAAAAAAAAAQT/xAAYEAADAQEAAAAAAAAAAAAAAAAAAREhEv/EABUBAQEAAAAAAAAAAAAAAAAAAAME/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AwZysduuggAUv/9lTVUlURS1URVNU';

    private const PROGRESSIVE_JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/4QCIRXhpZgAATU0AKgAAAAgAAgEPAAIAAAAMAAAAJoglAAQAAAABAAAAMgAAAABNQVJRVUUtVEVTVAAAAwABAAIAAAACTgAAAAACAAUAAAADAAAAXAAdAAIAAAALAAAAdAAAAAAAAAArAAAAAQAAACoAAAABAAAAAAAAAAEyMDI2OjAxOjAxAAD//gASY29tbWVudGFpcmUtdGVzdP/bAEMAGxIUFxQRGxcWFx4cGyAoQisoJSUoUTo9MEJgVWVkX1VdW2p4mYFqcZBzW12FtYaQnqOrratngLzJuqbHmairpP/bAEMBHB4eKCMoTisrTqRuXW6kpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpKSkpP/CABEIAAwACAMBIgACEQEDEQH/xAAVAAEBAAAAAAAAAAAAAAAAAAAABP/EABQBAQAAAAAAAAAAAAAAAAAAAAP/2gAMAwEAAhADEAAAAZwaf//EABQQAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEAAQUCP//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQMBAT8Bf//EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQIBAT8Bf//EABQQAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEABj8CP//EABUQAQEAAAAAAAAAAAAAAAAAABBB/9oACAEBAAE/IYf/2gAMAwEAAgADAAAAEM//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/EH//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EH//xAAXEAEBAQEAAAAAAAAAAAAAAAARIQEQ/9oACAEBAAE/EIJq3Xn/2VNVSVRFLVRFU1Q=';

    private Coach $coach;

    private Client $client;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutDefer();
        Storage::fake('photos');
        $this->coach = Coach::create(['name' => 'Coach', 'email' => 'coach@example.com', 'password' => 'x']);
        $this->client = $this->newClient();
    }

    private function newClient(?int $age = 30, bool $photos = true): Client
    {
        $client = $this->coach->clients()->create(['name' => 'Client Test', 'age' => $age, 'status' => 'active', 'photos' => $photos]);
        $client->program()->create(['data' => ProgramDefaults::emptyData()]);

        return $client;
    }

    private function asClient(string $method, string $path, array $data = [], ?Client $client = null)
    {
        Sanctum::actingAs(($client ?? $this->client)->fresh(), ['client']);

        return $this->json($method, '/api/client'.$path, $data);
    }

    private function asCoach(string $method, string $path = '', array $data = [], ?Coach $coach = null)
    {
        Sanctum::actingAs($coach ?? $this->coach, ['coach']);

        return $this->json($method, "/api/coach/clients/{$this->client->id}{$path}", $data);
    }

    private function health(bool $granted = true, ?Client $client = null)
    {
        return $this->asClient('POST', '/health-consent', ['granted' => $granted, 'textVersion' => HealthConsent::TEXT_VERSION], $client);
    }

    private function agree(bool $granted = true, ?Client $client = null)
    {
        return $this->asClient('POST', '/photo-consent', ['granted' => $granted, 'textVersion' => PhotoConsent::TEXT_VERSION, 'adultAlone' => $granted], $client);
    }

    private function upload(array $data = [], ?Client $client = null)
    {
        return $this->asClient('POST', '/photos', [
            'takenOn' => '2027-01-02', 'view' => 'front',
            'photo' => UploadedFile::fake()->createWithContent('photo.jpg', base64_decode(self::JPEG)), ...$data,
        ], $client);
    }

    private function files(): array
    {
        return Storage::disk('photos')->files();
    }

    /** Client avec ses deux accords et une photo. */
    private function ready(): int
    {
        $this->travelTo('2027-01-02 10:00:00');
        $this->health()->assertOk();
        $this->agree()->assertOk()->assertJson(['closed' => null, 'canAdd' => true]);

        return $this->upload()->assertOk()->json('photos.0.id');
    }

    private function assertGone(): void
    {
        $this->assertSame(0, ProgressPhoto::count());
        $this->assertSame([], $this->files());
    }

    public function test_client_and_coach_see_a_cleaned_image_stored_encrypted(): void
    {
        $id = $this->ready();
        $stored = Storage::disk('photos')->get($this->files()[0]);
        $this->assertStringNotContainsString("\xFF\xD8", $stored);

        foreach ([$this->asClient('GET', "/photos/$id"), $this->asCoach('GET', "/photos/$id")] as $response) {
            $response->assertOk()->assertHeader('Content-Type', 'image/jpeg');
            $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
            $this->assertSame([8, 12], array_slice(getimagesizefromstring($response->getContent()), 0, 2));
        }

        $this->asCoach('GET', '/photos')->assertJson(['closed' => null, 'photos' => [['id' => $id, 'view' => 'front', 'takenOn' => '2027-01-02']]]);
        $this->asCoach('GET')->assertJsonPath('client.lastPhotoOn', '2027-01-02');
        $this->asClient('GET', '/program')->assertJson(['photosOffered' => true]);
    }

    public function test_hidden_information_is_removed_and_other_files_are_refused(): void
    {
        foreach ([self::JPEG, self::PROGRESSIVE_JPEG] as $image) {
            $bytes = base64_decode($image);
            $this->assertStringContainsString('MARQUE-TEST', $bytes);
            $clean = JpegCleaner::clean($bytes);
            $this->assertSame([8, 12], array_slice(getimagesizefromstring($clean), 0, 2));
            foreach (['Exif', 'MARQUE-TEST', '2026:01:01', 'commentaire-test', 'SUITE-TEST'] as $hidden) {
                $this->assertStringNotContainsString($hidden, $clean);
            }
            $this->assertNull(JpegCleaner::clean(substr($bytes, 0, 200)));
        }

        $this->ready();
        $this->upload(['photo' => UploadedFile::fake()->createWithContent('photo.jpg', '<?php echo 1;')])->assertUnprocessable();
        $this->upload(['view' => 'autre'])->assertUnprocessable();
        $this->upload(['takenOn' => '2027-02-02'])->assertUnprocessable();
        $this->assertCount(1, $this->files());
    }

    public function test_nobody_else_sees_or_deletes(): void
    {
        $this->getJson('/api/client/photos/1')->assertUnauthorized();
        $id = $this->ready();

        $other = $this->newClient();
        $this->health(true, $other);
        $this->agree(true, $other);
        $this->asClient('GET', "/photos/$id", [], $other)->assertNotFound();
        $this->asClient('DELETE', "/photos/$id", [], $other)->assertNotFound();
        $this->getJson("/api/coach/clients/{$this->client->id}/photos")->assertForbidden();

        $stranger = Coach::create(['name' => 'Autre', 'email' => 'autre@example.com', 'password' => 'x']);
        foreach ([['GET', '/photos'], ['GET', "/photos/$id"], ['DELETE', "/photos/$id"]] as [$method, $path]) {
            $this->asCoach($method, $path, [], $stranger)->assertNotFound();
        }
        $this->assertCount(1, $this->files());
    }

    public function test_closed_without_each_condition(): void
    {
        $this->travelTo('2027-01-02 10:00:00');
        $this->agree()->assertForbidden()->assertJson(['closed' => 'health']);
        $this->health();
        $this->upload()->assertForbidden()->assertJson(['closed' => 'consent']);
        $this->asClient('POST', '/photo-consent', ['granted' => true, 'textVersion' => PhotoConsent::TEXT_VERSION])->assertUnprocessable();

        foreach ([[16, true, 'age'], [null, true, 'age'], [30, false, 'coach']] as [$age, $open, $reason]) {
            $client = $this->newClient($age, $open);
            $this->health(true, $client);
            $this->agree(true, $client)->assertForbidden()->assertJson(['closed' => $reason]);
            $client->photoConsents()->create(['granted' => true, 'text_version' => PhotoConsent::TEXT_VERSION]);
            $this->upload([], $client)->assertForbidden()->assertJson(['closed' => $reason]);
            $this->asClient('GET', '/program', [], $client)->assertJson(['photosOffered' => false]);
        }
        $this->assertGone();
    }

    public function test_deleting_and_replacing_remove_the_file(): void
    {
        $id = $this->ready();
        $first = $this->files();
        $id = $this->upload()->assertJsonCount(1, 'photos')->json('photos.0.id');
        $this->assertCount(1, $this->files());
        $this->assertNotSame($first, $this->files());

        $this->upload(['view' => 'back'])->assertJsonCount(2, 'photos');
        $this->asClient('DELETE', "/photos/$id")->assertOk()->assertJsonCount(1, 'photos');
        $this->asCoach('DELETE', '/photos/'.ProgressPhoto::value('id'))->assertOk();
        $this->assertGone();
    }

    public function test_every_withdrawal_erases_the_files(): void
    {
        $cases = [
            'accord photos' => fn () => $this->agree(false)->assertJson(['consent' => ['status' => 'refused'], 'photos' => []]),
            'accord santé' => fn () => $this->health(false),
            'effacement par le coach' => fn () => $this->asCoach('DELETE', '/health-data'),
            'photos coupées' => fn () => $this->asCoach('PUT', '', ['photos' => false]),
            'âge corrigé' => fn () => $this->asCoach('PUT', '', ['age' => 16, 'parentalConsent' => true]),
            'client supprimé' => fn () => $this->asCoach('DELETE'),
        ];

        foreach ($cases as $case => $withdraw) {
            $this->client = $this->newClient();
            $this->ready();
            $this->assertCount(1, $this->files(), $case);
            $this->assertTrue($withdraw()->isSuccessful(), $case);
            $this->assertGone();
        }
    }

    public function test_erasing_stays_possible_when_the_agreement_must_be_renewed(): void
    {
        $id = $this->ready();
        $this->client->photoConsents()->update(['text_version' => 'ancienne']);
        $this->asClient('GET', '/photos')->assertJson(['closed' => 'consent', 'photos' => [], 'hasPhotos' => true]);
        $this->asClient('GET', "/photos/$id")->assertNotFound();
        $this->asCoach('GET', "/photos/$id")->assertNotFound();
        $this->agree(false)->assertOk();
        $this->assertGone();
    }

    public function test_a_health_refusal_also_ends_the_photo_agreement(): void
    {
        $this->ready();
        $this->travel(1)->minutes();
        $this->health(false);
        $this->travel(1)->minutes();
        $this->health();
        $this->upload()->assertForbidden()->assertJson(['closed' => 'consent']);
        $this->travel(1)->minutes();
        $this->agree()->assertJson(['canAdd' => true]);
    }

    public function test_photos_disappear_three_months_after_the_end_even_for_a_client_who_still_visits(): void
    {
        $id = $this->ready();
        $this->asCoach('PUT', '', ['coachingEndedOn' => '2027-01-02', 'noFollowUp' => false])->assertJson(['coachingEndedOn' => '2027-01-02']);
        $this->asClient('GET', '/photos')->assertJson(['canAdd' => false])->assertJsonCount(1, 'photos');
        $this->upload(['view' => 'back'])->assertForbidden()->assertJson(['closed' => 'ended']);

        $this->travelTo('2027-03-01 10:00:00');
        $this->asClient('GET', "/photos/$id")->assertOk();
        $this->travelTo('2027-04-03 10:00:00');
        $this->client->fresh()->forceFill(['last_seen_at' => now()])->save();
        $this->asCoach('GET', "/photos/$id")->assertNotFound();
        $this->assertGone();
    }

    public function test_photos_disappear_without_any_visit_and_after_two_years(): void
    {
        $this->ready();
        $this->travelTo('2027-04-03 10:00:00');
        $this->asClient('GET', '/photos')->assertJsonCount(0, 'photos');
        $this->assertGone();

        $this->client = $this->newClient();
        $this->ready();
        $this->travelTo('2029-01-03 10:00:00');
        $this->client->fresh()->forceFill(['last_seen_at' => now()])->save();
        // Le ménage du jour est déjà passé : la photo ne se montre pas quand même.
        cache()->put(DailyCleanup::CACHE_KEY, true, now()->addDay());
        $this->asCoach('GET', '/photos')->assertJsonCount(0, 'photos');
        $this->assertCount(1, $this->files());
        cache()->forget(DailyCleanup::CACHE_KEY);
        $this->asCoach('GET', '/photos');
        $this->assertGone();
    }

    public function test_reopening_starts_the_delay_again_and_the_number_is_limited(): void
    {
        $this->client->forceFill(['photos' => false, 'last_seen_at' => now()->subYear(), 'invite_token' => 'ancien-lien'])->save();
        $this->asCoach('PUT', '', ['photos' => true, 'email' => 'nouvelle@example.com'])->assertOk();
        $this->assertNull($this->client->fresh()->invite_token);
        $this->ready();
        $this->asCoach('GET', '/photos')->assertJsonCount(1, 'photos');

        for ($day = 1; $day < Photos::MAX_PER_CLIENT; $day++) {
            $this->client->progressPhotos()->create(['taken_on' => now()->subDays($day), 'view' => 'front', 'path' => "x$day"]);
        }
        $this->upload(['view' => 'back'])->assertForbidden()->assertJson(['closed' => 'full']);
    }

    public function test_cleaning_removes_files_left_behind_but_not_the_others(): void
    {
        $this->ready();
        Storage::disk('photos')->put('oublie', 'x');
        Storage::disk('photos')->put('en-cours', 'x');
        touch(Storage::disk('photos')->path('oublie'), time() - 7200);
        touch(Storage::disk('photos')->path(ProgressPhoto::value('path')), time() - 7200);

        Photos::clean();

        $this->assertEqualsCanonicalizing(['en-cours', ProgressPhoto::value('path')], $this->files());
    }

    public function test_a_visit_is_noted_without_moving_the_client_in_the_coach_list(): void
    {
        $closed = $this->newClient(30, false);
        $this->asClient('GET', '/me', [], $closed)->assertOk();
        $this->assertNull($closed->fresh()->last_seen_at);

        $before = $this->client->fresh()->updated_at;
        $this->travel(2)->days();
        $this->asClient('GET', '/me')->assertOk();
        $this->assertTrue($this->client->fresh()->last_seen_at->isSameDay(now()));
        $this->assertEquals($before, $this->client->fresh()->updated_at);
    }

    public function test_the_text_shown_on_the_site_matches_the_recorded_version(): void
    {
        $this->assertStringContainsString("PHOTO_CONSENT_VERSION = '".PhotoConsent::TEXT_VERSION."'", file_get_contents(base_path('../src/lib/photos.ts')));
    }
}
