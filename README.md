# Explainer kit renders

GitHub Actions compute for @ExplainerMaan cartoon-short-kit frames.
The kit-frames workflow runs twice a day (03:00 and 15:00 IST), rendering the
ranges in queue.json with at most 2 parallel runners and uploading frames as
artifacts. Set enabled to true and advance ranges as batches are downloaded
and verified locally.
