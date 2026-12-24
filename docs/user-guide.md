# User guide

[← Back to the README](../README.md)

- [Create an account](#create-an-account)
- [Link and sync a platform](#link-and-sync-a-platform)
- [Read your activity streak](#read-your-activity-streak)
- [Add a contest result](#add-a-contest-result)
- [Record hackathons](#record-hackathons)
- [Import from Devpost](#import-from-devpost)
- [Add Kaggle rankings](#add-kaggle-rankings)
- [Find and follow people](#find-and-follow-people)
- [Control what is public](#control-what-is-public)

## Create an account

Register at `/register` with a username, email address, full name and password. You can change your profile, pictures, email and password later under **Settings**. Deleting your account asks for your username and current password.

## Link and sync a platform

Open **Platforms**, choose a platform and enter your handle. You can link one account per platform.

| Platform | What to enter |
| --- | --- |
| Codeforces, AtCoder | Your handle |
| LeetCode | Your username |
| CTFtime | The numeric team ID from your team's page address |
| Kaggle, Devpost | Your username |

For Codeforces, AtCoder, LeetCode and CTFtime, choose **Sync** to fetch your results. Stalker then shows the stored copy, so sync again after a contest. If you sync too soon, it tells you to wait.

AtCoder submissions arrive in parts. Until the whole history is stored, totals are marked incomplete.

## Read your activity streak

The dashboard calendar covers the last 12 weeks and counts accepted submissions from Codeforces, AtCoder and LeetCode. Days follow **UTC**, so a late-night submission can land on a neighbouring day.

A streak still counts if you were active yesterday but not yet today. A day without enough data is shown as unknown rather than zero.

## Add a contest result

Use this for results your linked accounts can't show, such as an onsite ICPC regional. The competitive programming, CTF and datathon pages each have their own contest list.

1. Enter the contest name, type, date, and whether it was onsite or online.
2. Enter your rank, or state that there was no official rank.
3. Add optional details: team, award, organiser, location and a description.
4. Add proof: a certificate file, a link, or both.
5. Publish it when you are ready.

| Rule | Limit |
| --- | --- |
| Certificate types | PDF, JPG, PNG, WebP |
| Certificate size | 5 MB |
| Entries per account | 200 |

An entry **can't be public without proof**. If you remove the last proof from a published entry, it becomes private again.

> [!IMPORTANT]
> Anyone who can open your profile can open the certificate of a published entry. Check it for personal details first.

Profiles show the label "Proof provided". Stalker does not verify the claim.

## Record hackathons

On the **Hackathons** page you can record events, your participation, projects, submissions and achievements. New projects and participations are private, and each is published separately.

## Import from Devpost

Stalker does not read Devpost pages. You provide a JSON file:

1. Link your Devpost account.
2. Copy [`examples/devpost_import_v1.json`](../examples/devpost_import_v1.json) and replace every placeholder.
3. Upload it and review the preview. Nothing is saved at this point.
4. Confirm the import within 15 minutes.

A file can hold up to 100 projects, with up to 20 submissions each, and must be 1 MB or smaller. Imported records can't be edited by hand.

If an imported record looks like one you added yourself, Stalker suggests a review. Marking the pair as related or distinct never merges, deletes or publishes anything.

## Add Kaggle rankings

Link your Kaggle username, then enter your ranking for Competitions, Code and Datasets on the **Datathons** page. These values are self-reported, and you can edit or remove each track.

## Find and follow people

**Find people** searches public profiles by name, username or institution, using at least two characters. Open a profile to follow or unfollow it, or to see its followers and the people it follows.

## Control what is public

| Item | Default | Who sees it once public |
| --- | --- | --- |
| Profile | Public | Anyone with the link |
| Linked platforms and their results | Follow the profile | Anyone who can open the profile |
| Hackathon projects and participations | Private | Anyone who can open the profile |
| Contest results and certificates | Private | Anyone who can open the profile |
| Dashboard, activity streak and email address | Always private | Only you |

Make your whole profile private in **Settings**. It then disappears from search and follow lists, and its link stops working for everyone but you.
