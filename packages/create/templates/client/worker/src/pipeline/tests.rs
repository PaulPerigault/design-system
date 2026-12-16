use super::*;
use std::cell::{Cell, RefCell};
use std::future::Future;
use std::pin::pin;
use std::task::{Context, Poll, Waker};

fn block_on<T>(future: impl Future<Output = T>) -> T {
    let mut future = pin!(future);
    let mut cx = Context::from_waker(Waker::noop());
    loop {
        if let Poll::Ready(value) = future.as_mut().poll(&mut cx) {
            return value;
        }
    }
}

struct Gate(bool);
impl Limiter for Gate {
    async fn allow(&self, _key: &str) -> bool {
        self.0
    }
}

struct Token(&'static str);
impl Verifier for Token {
    async fn verify(&self, token: Option<&str>) -> bool {
        token == Some(self.0)
    }
}

#[derive(Default)]
struct Outbox {
    sent: RefCell<Vec<String>>,
    broken: Cell<bool>,
}
impl Mailer for Outbox {
    async fn send(&self, contact: &Contact) -> bool {
        self.sent.borrow_mut().push(contact.email.clone());
        !self.broken.get()
    }
}

const GOOD: &str = "name=Ada&email=ada%40exemple.fr&message=Bonjour+je+voudrais+un+devis";

fn run<V: Verifier>(body: &str, gate: bool, verifier: &V, outbox: &Outbox) -> Verdict {
    block_on(process(
        body,
        "203.0.113.7",
        (&Gate(gate), verifier, outbox),
    ))
}

#[test]
fn sends_a_valid_message() {
    let outbox = Outbox::default();
    assert_eq!(run(GOOD, true, &NoCheck, &outbox), Verdict::Thanks);
    assert_eq!(outbox.sent.borrow().as_slice(), ["ada@exemple.fr"]);
}

#[test]
fn rate_limit_comes_first_and_sends_nothing() {
    let outbox = Outbox::default();
    assert_eq!(run(GOOD, false, &NoCheck, &outbox), Verdict::TooMany);
    assert!(outbox.sent.borrow().is_empty());
}

#[test]
fn honeypot_answers_thanks_without_sending() {
    let outbox = Outbox::default();
    let body = format!("{GOOD}&website=http%3A%2F%2Fspam.example");
    assert_eq!(run(&body, true, &NoCheck, &outbox), Verdict::Thanks);
    assert!(outbox.sent.borrow().is_empty());
}

#[test]
fn invalid_fields_fail_without_sending() {
    let outbox = Outbox::default();
    assert_eq!(
        run("name=&email=x&message=court", true, &NoCheck, &outbox),
        Verdict::Failure(Reason::Fields)
    );
    assert!(outbox.sent.borrow().is_empty());
}

#[test]
fn token_is_required_when_a_verifier_is_set() {
    let outbox = Outbox::default();
    assert_eq!(
        run(GOOD, true, &Token("ok"), &outbox),
        Verdict::Failure(Reason::Token)
    );
    let wrong = format!("{GOOD}&{TURNSTILE_FIELD}=bad");
    assert_eq!(
        run(&wrong, true, &Token("ok"), &outbox),
        Verdict::Failure(Reason::Token)
    );
    let right = format!("{GOOD}&{TURNSTILE_FIELD}=ok");
    assert_eq!(run(&right, true, &Token("ok"), &outbox), Verdict::Thanks);
    assert_eq!(outbox.sent.borrow().len(), 1);
}

#[test]
fn mailer_failure_is_a_failure() {
    let outbox = Outbox::default();
    outbox.broken.set(true);
    assert_eq!(
        run(GOOD, true, &NoCheck, &outbox),
        Verdict::Failure(Reason::Send)
    );
}

#[test]
fn reasons_have_one_word_codes() {
    assert_eq!(Reason::Fields.code(), "champs");
    assert_eq!(Reason::Token.code(), "jeton");
    assert_eq!(Reason::Send.code(), "envoi");
}
