# goof example

This is an example to demonstrate database connectivity and CRUD proficiencies.

The database (collection) we are using is `goof` (that is the name).

We are using the database named `goof` we are using the collection `example1`

```
use goof
db.example1.find().pretty()

```

Will return all the records for this example

There will nothing useful from the code produced other than the know we can do all the things we need
to build a knowledge base.

### Settings

- We
- We will be working in `docs-living/features/00000-goof-setup/script`
- We run scripts as `npx ts-node the/script/name.ts`

### Example 1

Create script file docs-living/features/00000-goof-setup/script/example1-goof.ts

It should create 100 documents in the collection. The documents will have the shape

```
{
  _id: [system uuid]
  name: '{random number} some random name'
  value: [random number between 0 to 10]
}
```

It then should query for all records with a value greater than 5,

It will display the output of the query.
